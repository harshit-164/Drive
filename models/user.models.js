const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    UserName: {
        type: String,
        required: true,
        unique: true, // <-- set this to true
        trim: true,
        lowercase: true,
        minlength: [3, 'UserName must be at least 3 characters long']
    },
    email: {
         type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
        minlength: [13, 'UserName must be at least 3 characters long']
    },
    password: {
        type: String,
        required: true,
        trim: true,
        minlength: [6, 'Password must be at least 6 characters long']
    },
    // This will store an array of file objects.
    // Each object will have a fileName and a fileUrl.
    files: [
        {
            fileName: { type: String, required: true },
            fileUrl: { type: String, required: true }
        }
    ]

});

const User = mongoose.model('User', userSchema);

module.exports = User;