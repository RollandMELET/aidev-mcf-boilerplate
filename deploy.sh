#!/bin/bash

# Ensure Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "Firebase CLI not found. Installing..." >&2
    curl -sL https://firebase.tools | bash
    echo "Firebase CLI installed successfully." >&2
fi

# Check for required dependencies
check_dependency() {
    if ! command -v $1 &> /dev/null; then
        echo "❌ $1 is required but not installed." >&2
        echo "Please install $1 first and try again." >&2
        exit 1
    fi
}

check_dependencies() {
    echo "🔍 Checking dependencies..." >&2
    
    check_dependency "jq"
    check_dependency "node"
    check_dependency "npm"
    check_dependency "firebase"
    check_dependency "yarn"

    echo "🔑 Checking Firebase login status..." >&2
    if ! firebase projects:list > /dev/null 2>&1; then
        echo "❌ You need to be logged in to Firebase. Please run 'firebase login' first." >&2
        exit 1
    fi
}

# Function to check Firebase login status
check_firebase_login() {
    # Check if user is logged in to Firebase
    if ! firebase projects:list > /dev/null 2>&1; then
        echo "🔑 Not logged into Firebase. Attempting to log in..." >&2
        if ! firebase login; then
            echo "❌ Firebase login failed. Please try again." >&2
            exit 1
        fi
    fi
    echo "✅ Firebase login verified"
}

# Function to check dependencies
check_dependencies_new() {
    local dependencies=("node" "npm" "firebase" "jq")
    local missing_deps=()

    for dep in "${dependencies[@]}"; do
        if ! command -v "$dep" &> /dev/null; then
            missing_deps+=("$dep")
        fi
    done

    if [ ${#missing_deps[@]} -gt 0 ]; then
        echo "❌ Missing dependencies: ${missing_deps[*]}" >&2
        echo "Please install the following: ${missing_deps[*]}" >&2
        exit 1
    fi
    echo "✅ All dependencies are installed"
}

# Initialize script and check dependencies
init_script() {
    echo "🔍 Checking dependencies..." >&2
    check_dependencies_new

    # echo "🔑 Checking Firebase login status..." >&2
    # check_firebase_login
}

# Select or create a Firebase project
select_firebase_project() {
    local force_select=${1:-false}  # Parameter to force selection menu, defaults to false
    local project_id=""
    
    # First, check if a project is already selected (only if not forcing selection)
    if [ "$force_select" = false ]; then
        project_id="$(firebase use --json 2>/dev/null | jq -r '.result' 2>/dev/null | tr -d '" ')"
        
        # If a project is selected, verify it exists and we have access
        if [ -n "$project_id" ]; then
            if firebase projects:list --json | jq -e --arg pid "$project_id" '.result[] | select(.projectId == $pid)' > /dev/null; then
                echo "Using existing Firebase project: $project_id" >&2
                echo "$project_id"
                return 0
            else
                echo "⚠️ Previously selected project $project_id is not accessible" >&2
                project_id=""
            fi
        fi
    fi
    
    while [ -z "$project_id" ]; do
        echo >&2
        echo "📝 Firebase Project Setup" >&2
        echo "------------------------" >&2
        echo "1) Use an existing Firebase project" >&2
        echo "2) Create a new Firebase project" >&2
        echo >&2
        read -p "Enter your choice (1 or 2): " choice >&2
        
        case "$choice" in
            1)
                # List existing projects
                echo >&2
                echo "📋 Your Firebase Projects" >&2
                echo "------------------------" >&2
                
                # Get and display project list
                projects=$(firebase projects:list --json)
                if [ $? -ne 0 ]; then
                    echo "❌ Failed to list projects. Please ensure you're logged in." >&2
                    continue
                fi
                
                # Display available projects with numbers
                echo "Available project IDs:" >&2
                echo "" >&2
                echo "$projects" | jq -r '.result[] | .projectId' >&2
                echo >&2
                
                echo "ℹ️  Enter a Project ID from the list above (e.g., 'my-project')" >&2
                read -p "Project ID: " project_id >&2
                
                # Debug: Show what was selected
                echo "Selected project ID: $project_id" >&2
                
                # Validate project selection
                if [ -z "$project_id" ]; then
                    echo "❌ Project ID cannot be empty" >&2
                    project_id=""
                    continue
                fi
                
                if ! echo "$projects" | jq -e --arg pid "$project_id" '.result[] | select(.projectId == $pid)' > /dev/null; then
                    echo "❌ Invalid Project ID. Please choose from the list." >&2
                    project_id=""
                    continue
                fi
                ;;
                
            2)
                # Create new project
                echo >&2
                echo "🆕 Create New Firebase Project" >&2
                echo "-----------------------------" >&2
                read -p "Enter project name (e.g., 'My Wonderful Project'): " project_name >&2
                
                if [ -z "$project_name" ]; then
                    echo "❌ Project name cannot be empty" >&2
                    continue
                fi

                project_name="$(echo $project_name | tr ' ./+' '----' | tr '[:upper:]' '[:lower:]')"

                echo "Creating project '$project_name'..." >&2
                
                if ! firebase projects:create "$project_name" >&2; then
                    echo "❌ Failed to create project" >&2
                    continue
                fi
                
                echo "⏳ Waiting 1 minute for project creation..." >&2
                sleep 60
                
                # Get the project ID from the newly created project
                project_id=$(firebase projects:list --json | jq -r --arg name "$project_name" '.result[] | select(.name == $name) | .projectId')
                
                if [ -z "$project_id" ]; then
                    echo "❌ Failed to get project ID" >&2
                    continue
                fi
                
                echo "✅ Project created successfully!" >&2
                echo "Created project ID: $project_id" >&2
                ;;
                
            *)
                echo "❌ Invalid choice. Please enter 1 or 2." >&2
                continue
                ;;
        esac
    done
    
    # Set the selected project as the current project
    if ! firebase use "$project_id" >&2; then
        echo "❌ Failed to set project $project_id" >&2
        return 1
    fi
    
    # Only the project ID goes to STDOUT
    echo "$project_id"
}

# Function to select Firebase app
select_firebase_app() {
    local project_id="$1"
    local force_select=${2:-false}  # Parameter to force selection menu, defaults to false
    
    # First, check if an app already exists for this project
    local existing_app_id=""
    local apps_list
    apps_list=$(firebase apps:list WEB --json 2>/dev/null)
    
    if [ $? -eq 0 ] && [ -n "$apps_list" ]; then
        existing_app_id=$(echo "$apps_list" | jq -r '.result[] | select(.projectId == "'"$project_id"'") | .appId' | head -n 1)
    fi
    
    # If we found an existing app and we're not forcing selection, use it
    if [ -n "$existing_app_id" ] && [ "$force_select" = false ]; then
        echo "Using existing Firebase app ID: $existing_app_id" >&2
        echo "$existing_app_id"
        return 0
    fi
    
    echo -e "\n📱 Firebase App Setup" >&2
    echo "------------------------" >&2
    echo "1) Use an existing Firebase app" >&2
    echo "2) Create a new Firebase app" >&2
    
    local choice
    while true; do
        read -p "Enter your choice (1 or 2): " choice >&2
        case $choice in
            1)
                echo -e "\n📋 Your Firebase Apps" >&2
                echo "------------------------" >&2
                echo "✔ Preparing the list of your Firebase apps" >&2
                firebase apps:list WEB >&2
                echo >&2
                read -p "Enter the App ID from the list above: " app_id >&2
                if [ -n "$app_id" ]; then
                    echo "Selected app ID: $app_id" >&2
                    echo "$app_id"
                    return 0
                fi
                ;;
            2)
                echo -e "\n🆕 Creating new Firebase app..." >&2
                # Generate suggested app name based on project ID
                local suggested_name="${project_id}-app"
                echo "Suggested app name: $suggested_name" >&2
                echo "Press Enter to use this name or type a custom name:" >&2
                read -p "> " custom_name >&2
                
                local app_name
                if [ -z "$custom_name" ]; then
                    app_name="$suggested_name"
                    echo "Using suggested name: $app_name" >&2
                else
                    app_name="$custom_name"
                    echo "Using custom name: $app_name" >&2
                fi
                
                local create_output
                create_output=$(firebase apps:create WEB "$app_name" --json)
                local new_app_id=$(echo "$create_output" | jq -r '.result.appId // empty')
                
                if [ -n "$new_app_id" ]; then
                    echo "✅ Successfully created app with ID: $new_app_id" >&2
                    echo "$new_app_id"
                    return 0
                else
                    echo "❌ Failed to create new app" >&2
                    return 1
                fi
                ;;
            *)
                echo "❌ Invalid choice. Please enter 1 or 2." >&2
                ;;
        esac
    done
}

# Function to set Firebase app configuration
set_firebase_app() {
    if [ -z "$1" ]; then
        echo "Error: App ID not provided to set_firebase_app" >&2
        echo "Usage: set_firebase_app <app_id>" >&2
        exit 1
    fi
    local app_id="$1"
    
    echo "Setting up Firebase app configuration..." >&2
    local config_output
    config_output=$(firebase apps:sdkconfig WEB "$app_id" --json)


    # local project_id=$(firebase use --json | jq -r '.result')
    # local config=$(firebase apps:sdkconfig web --json | tr '\n' ' ' )
    # local api_key=$(echo "$config" | jq -r '.result.sdkConfig.apiKey' )
    # local messaging_sender_id=$(echo "$config" | jq -r '.result.sdkConfig.messagingSenderId')
    # local app_id=$(echo "$config" | jq -r '.result.sdkConfig.appId')


    echo "$config_output" | jq -r '.result.sdkConfig' > firebase_config.json
    
    if [ ! -f firebase_config.json ]; then
        echo "Error: Failed to save Firebase app configuration" >&2
        exit 1
    fi
    
    echo "✅ Firebase app configuration saved successfully" >&2
}

# Function to get Firebase app configuration
get_firebase_config() {
    echo "Fetching Firebase app configuration..." >&2
    local project_id="$1"
    
    # Ensure we're using the right project
    firebase use "$project_id" >&2
    
    # Select Firebase app and get its configuration
    local app_id
    app_id=$(select_firebase_app "$project_id")
    if [ -z "$app_id" ]; then
        echo "Error: Failed to get Firebase app ID" >&2
        exit 1
    fi
    
    set_firebase_app "$app_id"
}

# Fetch Firebase configuration and set environment variables
fetch_and_set_env_vars() {
    if [ -z "$1" ]; then
        echo "Error: Project ID not provided to fetch_and_set_env_vars" >&2
        echo "Usage: fetch_and_set_env_vars <project_id>" >&2
        exit 1
    fi
    local project_id="$1"
    
    echo "🔧 Setting up environment variables..." >&2
    
    # We don't need to fetch the app configuration here
    # It's already been done by select_firebase_app and saved to firebase_config.json
    
    if [ ! -f firebase_config.json ]; then
        echo "Error: Firebase configuration file not found. Please ensure app selection was successful." >&2
        exit 1
    fi
    
    # Extract values from the saved configuration
    export NEXT_PUBLIC_FIREBASE_PROJECT_ID=$(jq -r '.projectId' firebase_config.json)
    export NEXT_PUBLIC_FIREBASE_API_KEY=$(jq -r '.apiKey' firebase_config.json)
    export NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=$(jq -r '.authDomain' firebase_config.json)
    export NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=$(jq -r '.storageBucket' firebase_config.json)
    export NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=$(jq -r '.messagingSenderId' firebase_config.json)
    export NEXT_PUBLIC_FIREBASE_APP_ID=$(jq -r '.appId' firebase_config.json)
    
    echo "✅ Firebase configuration loaded successfully" >&2
}

# Function to validate environment variables
validate_env_vars() {
    local missing_vars=()
    
    # Required variables
    declare -a required_vars=(
        "APP_FIREBASE_API_KEY"
        "APP_FIREBASE_AUTH_DOMAIN"
        "APP_FIREBASE_PROJECT_ID"
        "APP_FIREBASE_STORAGE_BUCKET"
        "APP_FIREBASE_MESSAGING_SENDER_ID"
        "APP_FIREBASE_APP_ID"
        "OPENAI_API_KEY"
        "ADMIN_PASSWORD"
    )
    
    for var in "${required_vars[@]}"; do
        if [ -z "${!var}" ]; then
            missing_vars+=("$var")
        fi
    done
    
    if [ ${#missing_vars[@]} -ne 0 ]; then
        echo "❌ Missing required environment variables:" >&2
        printf '%s\n' "${missing_vars[@]}" >&2
        exit 1
    fi
}

# Setup environment variables
setup_env_files() {
    if [ -z "$1" ]; then
        echo "Error: Project ID not provided to setup_env_files" >&2
        echo "Usage: setup_env_files <project_id>" >&2
        exit 1
    fi
    local project_id="$1"
    
    echo "🔧 Setting up environment variables..." >&2
    
    # Fetch Firebase configuration and set environment variables
    fetch_and_set_env_vars "$project_id"
    
    # Get OpenAI API Key
    get_openai_key

    # Create .env files
    echo "Creating .env files for each package..." >&2
    
    # Functions .env
    if [ -f packages/functions/.env ]; then
        # Preserve existing variables
        cp packages/functions/.env packages/functions/.env.tmp
    fi
    
    cat > packages/functions/.env << EOL
PROJECT_ID=$project_id
OPENAI_API_KEY=$OPENAI_API_KEY
APP_FIREBASE_PROJECT_ID=$NEXT_PUBLIC_FIREBASE_PROJECT_ID
APP_FIREBASE_API_KEY=$NEXT_PUBLIC_FIREBASE_API_KEY
APP_FIREBASE_MESSAGING_SENDER_ID=$NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
APP_FIREBASE_APP_ID=$NEXT_PUBLIC_FIREBASE_APP_ID
EOL

    if [ -f packages/functions/.env.tmp ]; then
        # Restore any additional variables that were in the original file
        grep -v "^PROJECT_ID\|^OPENAI_API_KEY\|^APP_FIREBASE_" packages/functions/.env.tmp >> packages/functions/.env
        rm packages/functions/.env.tmp
    fi
    
    # Admin .env
    cat > packages/admin/.env << EOL
REACT_APP_FIREBASE_API_KEY=$NEXT_PUBLIC_FIREBASE_API_KEY
REACT_APP_FIREBASE_AUTH_DOMAIN=$NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
REACT_APP_FIREBASE_PROJECT_ID=$NEXT_PUBLIC_FIREBASE_PROJECT_ID
REACT_APP_FIREBASE_STORAGE_BUCKET=$NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=$NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
REACT_APP_FIREBASE_APP_ID=$NEXT_PUBLIC_FIREBASE_APP_ID
OPENAI_API_KEY=$OPENAI_API_KEY
EOL
    
    # Mobile .env
    cat > packages/mobile/.env << EOL
EXPO_PUBLIC_FIREBASE_API_KEY=$NEXT_PUBLIC_FIREBASE_API_KEY
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=$NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
EXPO_PUBLIC_FIREBASE_PROJECT_ID=$NEXT_PUBLIC_FIREBASE_PROJECT_ID
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=$NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=$NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
EXPO_PUBLIC_FIREBASE_APP_ID=$NEXT_PUBLIC_FIREBASE_APP_ID
EXPO_PUBLIC_OPENAI_API_KEY=$OPENAI_API_KEY
EOL

    echo "✅ Environment files created successfully!" >&2
}

# Function to clear all environment configurations
clear_all_env() {
    echo "🧹 Clearing all environment configurations..." >&2
    rm -f .env
    rm -f packages/*/.env
    rm -f .firebaserc
    rm -f packages/*/.firebaserc
    
    # Clear Firebase global configuration
    if [ -f "$HOME/.config/configstore/firebase-tools.json" ]; then
        echo "🧹 Clearing Firebase global configuration..." >&2
        rm -f "$HOME/.config/configstore/firebase-tools.json"
    fi
    
    # Clear Firebase active project
    firebase use --clear >/dev/null
    
    echo "✅ All configurations cleared" >&2
}

# Remove all .firebaserc files in the monorepo
clear_firebaserc_files() {
    echo "🧹 Clearing all .firebaserc files in the monorepo..." >&2
    find . -name ".firebaserc" -type f -delete
    echo "All .firebaserc files have been removed." >&2
}

# Check Firestore existence
check_firestore_existence() {
    echo "Checking if Firestore is initialized..." >&2
    local project_id="$1"
    # Attempt to list collections as a way to check Firestore existence
    if firebase firestore:databases:list --project $project_id | grep -q "(default)"; then
        return 0
    else
        return 1
    fi
}

# Prompt user to create Firestore database
prompt_firestore_creation() {
    local project_id="$1"
    while true; do
        echo "\n========================================" >&2
        echo "🔥 IMPORTANT: INITIALIZE FIRESTORE DATABASE 🔥" >&2
        echo "========================================" >&2
        echo "Please go to the following URL to create your Firestore database:" >&2
        echo "https://console.firebase.google.com/project/$project_id/firestore" >&2
        echo -e "\nOnce you've created the database, come back here and press ENTER to continue." >&2
        read -p "Press ENTER when ready..." >&2
        if check_firestore_existence "$project_id"; then
            echo "Firestore database is initialized. Proceeding..." >&2
            break
        else
            echo "Firestore database not found. Please ensure it is created before proceeding." >&2
        fi
    done
}

# Update .firebaserc file with new project information
update_firebaserc() {
    local project_id="$1"
    echo "Updating .firebaserc with project ID: $project_id" >&2
    cat > .firebaserc << EOL
{
  "projects": {
    "default": "$project_id"
  }
}
EOL
}

# Ensure the correct Firebase project is used
set_firebase_project() {
    local project_id=""
    
    echo "📋 Your Firebase Projects" >&2
    echo "------------------------" >&2
    firebase projects:list >&2
    echo >&2
    
    read -p "Enter the Project ID from the list above: " project_id
    
    if [ -z "$project_id" ]; then
        echo "❌ Project ID cannot be empty" >&2
        return 1
    fi
    
    # Set the project
    if ! firebase use "$project_id" >&2; then
        echo "❌ Failed to set project $project_id" >&2
        return 1
    fi
    
    echo "✅ Using project: $project_id" >&2
    return 0
}

# Enhanced error handling for Firebase commands
run_firebase_command() {
    local cmd="$1"
    local max_retries=3
    local retry_count=0
    local timeout_seconds=300  # 5 minutes timeout
    
    while true; do
        # Run command with timeout using perl (available on macOS)
        if perl -e 'alarm shift @ARGV; exec @ARGV' "$timeout_seconds" $cmd; then
            return 0
        fi
        
        retry_count=$((retry_count + 1))
        if [ $retry_count -lt $max_retries ]; then
            echo "⚠️ Command failed, retrying in 5 seconds... (Attempt $retry_count of $max_retries)" >&2
            sleep 5
        fi
    done
    
    echo "❌ Command failed after $max_retries attempts" >&2
    return 1
}

# Handle create command
handle_create() {
    # Get Firebase project and export it
    export FIREBASE_PROJECT_ID=$(select_firebase_project true)
    
    # Get Firebase app and export it
    export FIREBASE_APP_ID=$(select_firebase_app "$FIREBASE_PROJECT_ID" true)
    set_firebase_app "$FIREBASE_APP_ID"
    
    # Setup environment files and initialize Firebase
    setup_env_files "$FIREBASE_PROJECT_ID"
    update_firebaserc "$FIREBASE_PROJECT_ID"
    init_firebase
    prompt_firestore_creation "$FIREBASE_PROJECT_ID"

    echo
    echo "⚠️  Important: Email Authentication Setup Required"
    echo "--------------------------------------------"
    echo "Please enable Email/Password authentication in your Firebase project:"
    echo "1. Go to: https://console.firebase.google.com/project/$FIREBASE_PROJECT_ID/authentication/providers"
    echo "2. Click on 'Email/Password' provider"
    echo "3. Toggle the switch to enable it"
    echo "4. Click 'Save'"
    echo
    read -p "Press Enter once you've enabled Email/Password authentication... "
    echo

    # Install dependencies
    echo "📦 Installing dependencies..." >&2
    yarn install
    
    # Deploy Firestore Rules and Indexes
    echo "📋 Deploying Firestore Rules and Indexes..." >&2
    run_firebase_command "firebase deploy --only firestore -P $FIREBASE_PROJECT_ID"
    
    # Deploy Firebase Functions
    deploy_functions "$FIREBASE_PROJECT_ID"
    
    # Build and deploy Admin interface
    echo "🎨 Building and deploying Admin interface..." >&2
    cd packages/admin
    yarn install
    yarn build
    run_firebase_command "firebase deploy --only hosting -P $FIREBASE_PROJECT_ID"
    cd ../..
    
    echo "✅ Deployment completed!" >&2
    echo "Your application has been deployed successfully!" >&2
    echo "You can now access your admin interface through Firebase Hosting URL" >&2
    echo "Check the Firebase Console for more details: https://console.firebase.google.com" >&2
    echo "🌎 Your admin interface is available at: https://$FIREBASE_PROJECT_ID.web.app" >&2
    
    # Import sample data
    import_sample_data
}

# Handle update command
handle_update() {
    echo "🔍 Checking dependencies..."
    check_dependencies

    echo "🔑 Checking Firebase login status..."
    check_firebase_login

    echo "🔄 Updating environment variables..." >&2
    export FIREBASE_PROJECT_ID=$(select_firebase_project)
    setup_env_files "$FIREBASE_PROJECT_ID"
    pwd 
    # Ensure Firebase initialization
    init_firebase
    
    # After updating, run deployment
    echo "🚀 Starting deployment after update..." >&2
    handle_deploy
}

update_env_files() {
    local project_id="$1"
    local api_key="$2"

    # Update root .env
    sed -i '' "s/FIREBASE_PROJECT_ID=.*/FIREBASE_PROJECT_ID=$project_id/" .env
    sed -i '' "s/FIREBASE_API_KEY=.*/FIREBASE_API_KEY=$api_key/" .env

    # Update functions .env
    mkdir -p packages/functions
    sed -i '' "s/APP_FIREBASE_PROJECT_ID=.*/APP_FIREBASE_PROJECT_ID=$project_id/" packages/functions/.env
    sed -i '' "s/APP_FIREBASE_API_KEY=.*/APP_FIREBASE_API_KEY=$api_key/" packages/functions/.env

    echo "📝 Updated environment files with new Firebase configuration"
}

# Initialize Firestore
init_firestore() {
    echo "🔧 Initializing Firestore..." >&2
    
    # Create firestore.indexes.json if it doesn't exist
    if [ ! -f "firestore.indexes.json" ]; then
        cat > firestore.indexes.json << EOL
{
  "indexes": [],
  "fieldOverrides": []
}
EOL
    fi
    
    # Enable Firestore in the project
    echo "🔧 Creating Firestore database..." >&2
    firebase firestore:databases:create --location=$1 || true
    
    # Wait for Firestore to be ready
    echo "⏳ Waiting for Firestore to be ready..." >&2
    sleep 30
}

# Initialize Firebase project
init_firebase() {
    echo "🔧 Initializing Firebase project..." >&2
    
    # Create firebase.json if it doesn't exist
    if [ ! -f "firebase.json" ]; then
        cat > firebase.json << EOL
{
  "functions": {
    "source": "packages/functions"
  },
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  },
  "hosting": {
    "public": "packages/admin/build",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
EOL
    fi
    
    # Initialize Functions TypeScript configuration
    echo "🔧 Setting up Functions TypeScript configuration..." >&2
    cd packages/functions
    
    # Create tsconfig.json if it doesn't exist
    if [ ! -f "tsconfig.json" ]; then
        cat > tsconfig.json << EOL
{
  "compilerOptions": {
    "module": "commonjs",
    "noImplicitReturns": true,
    "noUnusedLocals": true,
    "outDir": "lib",
    "sourceMap": true,
    "strict": true,
    "target": "es2017",
    "skipLibCheck": true
  },
  "compileOnSave": true,
  "include": [
    "src"
  ]
}
EOL
    fi
    
    # Create src directory if it doesn't exist
    mkdir -p src
    
    # Add build script to package.json if it doesn't exist
    if ! grep -q '"build"' package.json; then
        # Create a temporary file
        TMP_FILE=$(mktemp)
        jq '.scripts.build = "tsc"' package.json > "$TMP_FILE"
        mv "$TMP_FILE" package.json
    fi
    
    cd ../..
    
    # Enable required features
    echo "🔧 Enabling required features..." >&2
    firebase experiments:enable webframeworks
    
    echo "✅ Firebase initialization completed!" >&2
}

# Get OpenAI API key from user
get_openai_key() {
    while true; do
        echo "🤖 Please enter your OpenAI API key (starts with 'sk-'):" >&2
        read -s OPENAI_API_KEY
        echo >&2
        
        # Debug info
        echo "Key length: ${#OPENAI_API_KEY}" >&2
        echo "Starts with sk-: $(if [[ $OPENAI_API_KEY =~ ^sk- ]]; then echo "yes"; else echo "no"; fi)" >&2
        
        # Validate key format (starts with sk- and minimum length of 51 characters)
        if [[ ! $OPENAI_API_KEY =~ ^sk- ]] || [ ${#OPENAI_API_KEY} -lt 51 ]; then
            echo "❌ Invalid OpenAI API key format. The key should start with 'sk-' and be at least 51 characters long." >&2
            continue
        fi
        
        # Test the key with a minimal API call
        echo "🔍 Validating OpenAI API key..." >&2
        api_response=$(curl -s -H "Authorization: Bearer $OPENAI_API_KEY" https://api.openai.com/v1/models)
        if echo "$api_response" | grep -q "error"; then
            echo "❌ API Error Response:" >&2
            echo "$api_response" | jq . >&2
            continue
        fi
        
        echo "✅ OpenAI API key validated successfully!" >&2
        break
    done
}

# Function to create admin user
create_admin_user() {
    local project_id="$1"
    local api_key="$2"
    local messaging_sender_id="$3"
    local app_id="$4"
    local import_email="import@user.com"
    local import_password=""

    # Get import password from .env files
    if [ -f .env ]; then
        import_password=$(grep "IMPORT_USER_PASSWORD" .env | cut -d'=' -f2 )
    fi

    # Check functions .env file if not found in root .env
    if [ -z "$import_password" ] && [ -f packages/functions/.env ]; then
        import_password=$(grep "IMPORT_USER_PASSWORD" packages/functions/.env | cut -d'=' -f2)
    fi

    if [ -z "$import_password" ]; then
        echo "❌ Error: Could not find IMPORT_USER_PASSWORD in .env files"
        return 1
    fi

    echo "🔑 Would you like to create an admin user? (y/n)"
    read -r create_admin
    
    if [[ "$create_admin" =~ ^[Yy]$ ]]; then
        echo "📧 Enter admin email:"
        read -r admin_email
        
        echo "🔒 Enter admin password:"
        read -rs admin_password
        echo ""  # Add newline after password input

        # Create a temporary .env file for the admin creation
        local temp_env_file="seed/temp_admin.env"
        cat > "$temp_env_file" << EOL
FIREBASE_PROJECT_ID=$project_id
FIREBASE_API_KEY=$api_key
FIREBASE_MESSAGING_SENDER_ID=$messaging_sender_id
FIREBASE_APP_ID=$app_id
IMPORT_USER_EMAIL=$import_email
IMPORT_USER_PASSWORD=$import_password
ADMIN_USER_EMAIL=$admin_email
ADMIN_USER_PASSWORD=$admin_password
EOL

        # Run the admin creation script
        cd seed
        yarn install
        node create-admin.js
        
        # Clean up temporary files
        rm temp_admin.env
        cd ..
        
        echo "✅ Admin user created successfully!"
    else
        echo "⏭️ Skipping admin user creation"
    fi
}

import_sample_data() {
    echo "🌱 Importing sample data..." >&2

    # Get current Firebase project details
    local project_id=$(firebase use --json | jq -r '.result')
    local config=$(firebase apps:sdkconfig web --json | tr '\n' ' ' )
    local api_key=$(echo "$config" | jq -r '.result.sdkConfig.apiKey' )
    local messaging_sender_id=$(echo "$config" | jq -r '.result.sdkConfig.messagingSenderId')
    local app_id=$(echo "$config" | jq -r '.result.sdkConfig.appId')

    echo "Debug: Firebase config values:"
    echo "Project ID: $project_id"
    echo "API Key: $api_key"
    echo "Messaging Sender ID: $messaging_sender_id"
    echo "App ID: $app_id"

    # Always use import@user.com as the import user email
    local import_email="import@user.com"
    local import_password=""

    # Check root .env file
    if [ -f .env ]; then
        import_password=$(grep "IMPORT_USER_PASSWORD" .env | cut -d'=' -f2 )
    fi

    # Check functions .env file
    if [ -z "$import_password" ] && [ -f packages/functions/.env ]; then
        import_password=$(grep "IMPORT_USER_PASSWORD" packages/functions/.env | cut -d'=' -f2)
    fi

    # Generate password if not found
    if [ -z "$import_password" ]; then
        # Generate a complex 24-character password
        import_password=$(openssl rand -base64 18 | tr -dc 'A-Za-z0-9!@#$%^&*()_+-=' | head -c 24)
    fi

    # Update .env files with Firebase config and import user credentials
    # Root .env
    if [ -f .env ]; then
        # Remove existing entries
        sed -i '' "/APP_FIREBASE_PROJECT_ID=/d" .env
        sed -i '' "/APP_FIREBASE_API_KEY=/d" .env
        sed -i '' "/APP_FIREBASE_MESSAGING_SENDER_ID=/d" .env
        sed -i '' "/APP_FIREBASE_APP_ID=/d" .env
        sed -i '' "/IMPORT_USER_EMAIL=/d" .env
        sed -i '' "/IMPORT_USER_PASSWORD=/d" .env

        # Add new entries
        echo "APP_FIREBASE_PROJECT_ID=$project_id" >> .env
        echo "APP_FIREBASE_API_KEY=$api_key" >> .env
        echo "APP_FIREBASE_MESSAGING_SENDER_ID=$messaging_sender_id" >> .env
        echo "APP_FIREBASE_APP_ID=$app_id" >> .env
        echo "IMPORT_USER_EMAIL=$import_email" >> .env
        echo "IMPORT_USER_PASSWORD=$import_password" >> .env
    fi

    # Functions .env
    if [ -f packages/functions/.env ]; then
        # Remove existing entries
        sed -i '' "/APP_FIREBASE_PROJECT_ID=/d" packages/functions/.env
        sed -i '' "/APP_FIREBASE_API_KEY=/d" packages/functions/.env
        sed -i '' "/APP_FIREBASE_MESSAGING_SENDER_ID=/d" packages/functions/.env
        sed -i '' "/APP_FIREBASE_APP_ID=/d" packages/functions/.env
        sed -i '' "/IMPORT_USER_EMAIL=/d" packages/functions/.env
        sed -i '' "/IMPORT_USER_PASSWORD=/d" packages/functions/.env

        # Add new entries
        echo "APP_FIREBASE_PROJECT_ID=$project_id" >> packages/functions/.env
        echo "APP_FIREBASE_API_KEY=$api_key" >> packages/functions/.env
        echo "APP_FIREBASE_MESSAGING_SENDER_ID=$messaging_sender_id" >> packages/functions/.env
        echo "APP_FIREBASE_APP_ID=$app_id" >> packages/functions/.env
        echo "IMPORT_USER_EMAIL=$import_email" >> packages/functions/.env
        echo "IMPORT_USER_PASSWORD=$import_password" >> packages/functions/.env
    fi

    # Export for current session
    export APP_FIREBASE_PROJECT_ID="$project_id"
    export APP_FIREBASE_API_KEY="$api_key"
    export APP_FIREBASE_MESSAGING_SENDER_ID="$messaging_sender_id"
    export APP_FIREBASE_APP_ID="$app_id"
    export IMPORT_USER_EMAIL="$import_email"
    export IMPORT_USER_PASSWORD="$import_password"

    # Run import script
    echo "🔄 Running import script..." >&2
    cd seed
    yarn install
    APP_FIREBASE_PROJECT_ID="$project_id" \
    APP_FIREBASE_API_KEY="$api_key" \
    APP_FIREBASE_MESSAGING_SENDER_ID="$messaging_sender_id" \
    APP_FIREBASE_APP_ID="$app_id" \
    IMPORT_USER_EMAIL="$import_email" \
    IMPORT_USER_PASSWORD="$import_password" \
    node import-data.js
    cd ..

    # After importing data, ask to create an admin user
    create_admin_user "$project_id" "$api_key" "$messaging_sender_id" "$app_id"

    echo "✅ Sample data import completed successfully!" >&2
}

# Check if project is on Blaze plan and prompt for upgrade if needed
check_blaze_plan() {
    local project_id="$1"
    local max_attempts=10
    local attempt=1
    
    while true; do
        echo "🔍 Checking project subscription plan..." >&2
        
        # Try to enable required APIs as a test
        if firebase deploy --only functions --project "$project_id" 2>&1 | grep -q "must be on the Blaze (pay-as-you-go) plan"; then
            echo >&2
            echo "⚠️  ===================== ACTION REQUIRED ===================== ⚠️" >&2
            echo "    Your project must be on the Blaze (pay-as-you-go) plan    " >&2
            echo "    to deploy Cloud Functions and use other required services. " >&2
            echo "                                                               " >&2
            echo "    Please visit:                                             " >&2
            echo "    https://console.firebase.google.com/project/$project_id/usage/details" >&2
            echo "\nOnce you've upgraded the plan, come back here and press ENTER to continue." >&2
            read -p "Press ENTER when ready..." >&2
            if [ $attempt -ge $max_attempts ]; then
                echo "❌ Maximum attempts reached. Please try again later or contact support." >&2
                return 1
            fi
            
            # Add a small delay to allow Firebase console to update
            echo "⏳ Waiting for plan update to propagate..." >&2
            sleep 10
        else
            echo "✅ Project is on Blaze plan, continuing deployment..." >&2
            return 0
        fi
    done
}

# Deploy Firebase Functions
deploy_functions() {
    local project_id="$1"
    echo "⚡ Building and deploying Firebase Functions..." >&2
    
    # Check if project is on Blaze plan
    if ! check_blaze_plan "$project_id"; then
        echo "❌ Failed to verify or upgrade to Blaze plan" >&2
        return 1
    fi
    
    cd packages/functions
    yarn install
    yarn build
    run_firebase_command "firebase deploy --only functions -P $project_id"
    cd ../..
}

# Deploy admin interface
handle_deploy_admin() {
    local project_id="$1"
    echo "🎨 Building and deploying Admin interface..." >&2
    cd packages/admin
    yarn install
    yarn build
    run_firebase_command "firebase deploy --only hosting -P $project_id"
    cd ../..
}

# Handle deploy command
handle_deploy() {
    echo "🔍 Checking dependencies..."
    check_dependencies

    echo "🔑 Checking Firebase login status..."
    check_firebase_login

    # Get current project ID from Firebase config
    local project_id
    project_id="$(firebase use --json | jq '.result' | tr -d '" ')"
    
    if [ -z "$project_id" ]; then
        echo "❌ No Firebase project selected. Please run './deploy.sh update' first" >&2
        exit 1
    fi

    # Deploy Functions
    deploy_functions "$project_id"
    
    # Deploy Admin interface
    handle_deploy_admin "$project_id"

    echo "✅ Deployment completed successfully!" >&2
}

# Main script initialization
init_script

case "$1" in
    "create")
        check_firebase_login
        handle_create
        ;;
    "update")
        check_firebase_login
        handle_update
        ;;
    "deploy")
        check_firebase_login
        handle_deploy
        ;;
    "clear")
        clear_all_env
        clear_firebaserc_files
        ;;
    "importsampledata")
        check_firebase_login
        import_sample_data
        ;;
    *)
        echo "Usage: $0 {create|update|deploy|clear|importsampledata}" >&2
        exit 1
        ;;
esac
