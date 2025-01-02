const { generateSalesScriptV2 } = require('./index');

// Mock request object
const mockRequest = {
    auth: {
        uid: 'test_user_id'
    },
    data: {
        scriptId: 'test_script_id'
    }
};

// Test the function
async function testGenerateScript() {
    try {
        const result = await generateSalesScriptV2(mockRequest);
        console.log('Success:', result);
    } catch (error) {
        console.error('Error:', error);
        console.error('Stack:', error.stack);
    }
}

testGenerateScript();
