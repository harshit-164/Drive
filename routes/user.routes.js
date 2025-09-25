const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const userModel = require('../models/user.models');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');


router.get('/register', (req, res) => {
    res.render('register');
});


router.post('/register',
    body('email').trim().isEmail().withMessage('Please provide a valid email.'),
    body('password').trim().isLength({ min: 6 }).withMessage('Password must be at least 6 characters long.'),
    body('UserName').trim().isLength({ min: 3 }).withMessage('Username must be at least 3 characters long.'),
    async (req, res) => {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            // In a real app, you would render the register page again with these errors.
            // For now, we'll send a JSON response.
            return res.status(400).json({
                errors: errors.array()
            });
        }

        try {
            const { UserName, email, password } = req.body;
            const hashPassword = await bcrypt.hash(password, 10);

            await userModel.create({
                UserName,
                email,
                password: hashPassword
            });

            // --- IMPORTANT CHANGE ---
            // After successful registration, send the user to the login page.
            res.redirect('/user/login');

        } catch (error) {
            // This will catch errors, like if the username or email is already taken.
            console.error("Registration Error:", error);
            // In a real app, you would redirect back to the register page with an error message.
            res.status(500).send("Error creating user. The username or email may already be in use.");
        }
    });

router.get('/login', (req, res) => {
    res.render('login');
});

router.post('/login',
    body('UserName').trim().notEmpty(),
    body('password').trim().notEmpty(),
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        try {
            const { UserName, password } = req.body;

            const user = await userModel.findOne({ UserName: UserName });
            if (!user) {
                // In a real app, you'd redirect to /login with an error message.
                return res.status(400).send('Username or Password is incorrect');
            }

            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                return res.status(400).send('Username or Password is incorrect');
            }

            const token = jwt.sign(
                {
                    userId: user._id,
                    UserName: user.UserName,
                    email: user.email
                },
                process.env.JWT_SECRET,
                { expiresIn: '1h' } // It's good practice to set an expiration time
            );

            // Set the cookie and redirect to the main application page.
            res.cookie('token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production' });
            res.redirect('/home');

        } catch (error) {
            console.error("Login Error:", error);
            res.status(500).send("An internal server error occurred.");
        }
    });

module.exports = router;

