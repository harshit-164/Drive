const jwt = require('jsonwebtoken');

/**
 * This is an Express middleware function.
 * It acts as a gatekeeper for routes that require a user to be logged in.
 */
const authMiddleware = (req, res, next) => {
    // 1. Look for the token in the browser's cookies.
    // We can access `req.cookies` because we are using the `cookie-parser` library in app.js.
    const token = req.cookies.token;

    // 2. If no token is found, the user is not logged in.
    // We deny access and redirect them to the login page.
    if (!token) {
        // 401 Unauthorized is the appropriate status code.
        return res.status(401).redirect('/user/login');
    }

    try {
        // 3. If a token is found, we try to verify it.
        // `jwt.verify` checks if the token was signed with our secret key and if it has expired.
        // If it's not valid, it will throw an error, and the code will jump to the `catch` block.
        const decodedPayload = jwt.verify(token, process.env.JWT_SECRET);
        
        // 4. If the token is valid, `decodedPayload` contains the user's info (userId, UserName, email).
        // We attach this information to the Express `req` (request) object.
        // This is a powerful pattern that makes the logged-in user's data available in any subsequent route handlers.
        req.user = decodedPayload;
        
        // 5. `next()` tells Express, "This check passed. Proceed to the next function in the chain."
        // (In our case, this will be the file upload handler).
        next();
    } catch (error) {
        // 6. If `jwt.verify` failed, it means the token is invalid or expired.
        // We deny access and send the user to the login page.
        console.error("Authentication Error:", error.message);
        return res.status(401).redirect('/user/login');
    }
};

// Export the middleware function so we can import and use it in our route files.
module.exports = authMiddleware;

