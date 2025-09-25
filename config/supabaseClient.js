const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');

// Load environment variables from your .env file
dotenv.config();

// Get the Supabase URL and Key from the environment variables
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

// Create a single, reusable Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

// Export the client so we can use it in other files
module.exports = supabase;