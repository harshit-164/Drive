const express = require('express');
const router = express.Router();
const multer = require('multer');
const supabase = require('../config/supabaseClient'); // Our custom Supabase connection client
const authMiddleware = require('../middleware/auth.middleware'); // Our custom "security guard" middleware
const User = require('../models/user.models'); // Your Mongoose User model

// --- Multer Configuration ---
// This tells multer to store the uploaded file temporarily in the server's RAM
// instead of saving it to the disk. This is efficient for immediately re-uploading to Supabase.
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// --- PROTECTED HOME PAGE ROUTE ---
// GET /home
// We add `authMiddleware` right before our main async function.
// Express will run authMiddleware first. If it succeeds (calls `next()`), our function will run.
// If it fails, authMiddleware will redirect to '/user/login' and this function will never be called.
router.get('/home', authMiddleware, async (req, res) => {
    try {
        // Because authMiddleware was successful, we know `req.user` exists and contains the token's payload.
        // We use the `userId` from the token to find the complete user document in our MongoDB.
        const user = await User.findById(req.user.userId);

        if (!user) {
            // This is a safety check in case the user was deleted from the DB but the token is still valid.
            console.log("User not found in database, redirecting to login.");
            return res.redirect('/user/login');
        }

        // We render the 'home.ejs' file from the `views` folder.
        // We pass an object `{ files: user.files }` to the view.
        // Inside home.ejs, a variable named `files` will be available, containing the user's array of files.
        res.render('home', { files: user.files });
    } catch (error) {
        console.error("Error fetching user files:", error);
        res.status(500).send("An error occurred while loading your files.");
    }
});

// --- PROTECTED FILE UPLOAD ROUTE ---
// POST /upload-file
// This route matches the `action` attribute in your home.ejs <form>.
// Middleware runs in sequence:
// 1. `authMiddleware`      - Checks if the user is logged in.
// 2. `upload.single('file')` - Looks for a file in the form data with the name 'file' and processes it using multer.
router.post('/upload-file', authMiddleware, upload.single('file'), async (req, res) => {
    try {
        const file = req.file;
        if (!file) {
            return res.status(400).send('No file was uploaded. Please select a file.');
        }

        // To prevent files with the same name from overwriting each other in Supabase,
        // we create a unique name by prepending the current timestamp.
        const uniqueFileName = `${Date.now()}-${file.originalname}`;

        // --- Step 1: Upload the file to Supabase Storage ---
        const { data, error } = await supabase.storage
            .from('uploads') // The bucket name must match what you created in the Supabase dashboard.
            .upload(uniqueFileName, file.buffer, { // `file.buffer` is the file data held in memory by multer.
                contentType: file.mimetype, // e.g., 'image/png', 'application/pdf'
            });

        if (error) {
            // If Supabase returns an error, we stop the process.
            throw error;
        }

        // --- Step 2: Get the public URL for the newly uploaded file ---
        const { data: { publicUrl } } = supabase.storage
            .from('uploads')
            .getPublicUrl(uniqueFileName);

        // --- Step 3: Update the user's document in MongoDB ---
        // We find the logged-in user again using their ID from the token.
        // The `findOneAndUpdate` method is efficient for finding and updating in one step.
        await User.findByIdAndUpdate(
            req.user.userId,
            { 
                $push: { // `$push` is a MongoDB operator that adds an element to an array.
                    files: {
                        fileName: file.originalname, // We store the original name for display purposes.
                        fileUrl: publicUrl           // We store the public Supabase URL.
                    }
                }
            }
        );

        // --- Step 4: Redirect the user back to the home page ---
        // After a successful upload, the user will be sent back to the home page,
        // which will now re-fetch the user and display the newly added file in the list.
        res.redirect('/home');

    } catch (error) {
        console.error('Error uploading file:', error);
        res.status(500).send('File upload failed. Please try again.');
    }
});

module.exports = router;

