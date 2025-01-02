Pre-prompt


NO ACTION is required for now, This prompt is just to give you the context for the following prompt requests. 
- The current app is a monorepo with multiple apps in the packages folder. They all use the same share firebase/firestore backend/database.
- Consider that the user is non-technical, so don't ask about complex things, the user can only copy & paste commands.
- Be sure to do not change the technology stack of the existing codebase. Downgrading or rebuilding features using with diffrent libraries to solve a bug is forbidden, unless it's specifically requested in the prompt. 
- In case of bugs, if you do not have enough context, logs or command output. Do not guess, don't hesitate to request the user to execute local comand for you to help you better understand the issues before to give random guests.
- When imcompability is detected between 2 libraries, always put the priority to the latest version and upgrade older libraries if needed.
- To simplyfy the deployment we use the deploy.sh (create|update|deploy) script. 
- The Firestore rules and indexes are in the firestore.rules and firestore.indexes.json files, located in the root of the monorepo.
- Try to suggest the commands referenced in the README.md file.
- Always keep in mind the Pre-prompt.md file for the prompt context. 
- DO NOT change the format of the existing API requests unless if it's specifically requested in the prompt or absoluely necessary.

The Purpose of this App is: 
- A Template mobile, web and admin apps for people who want to use A.I. to develop their project. 

