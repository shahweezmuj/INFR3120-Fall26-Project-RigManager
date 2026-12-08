<<<<<<< HEAD
// SOURCE: Derived from CRUD_Part-1 and MongoDB Cloud Deployment
=======
// SOURCE: Derived from CRUD_Part-1 and MongoDB Cloud Deployment.pdf
>>>>>>> 3f5995cb694648a2774144e4d43485be8187cc2d
//

const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`Connected to MongoDB Atlas: ${conn.connection.host}`);
  } catch (err) {
    console.error(`Database Connection Error: ${err.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;