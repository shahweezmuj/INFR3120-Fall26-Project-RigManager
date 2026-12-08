// SOURCE: From Lecture on Bonus Assignment & Passport Local Mongoose
//

const mongoose = require('mongoose');
const passportLocalMongoose = require('passport-local-mongoose');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  email: { type: String, trim: true, default: "" },
  displayName: { type: String, required: true, trim: true },
  created: { type: Date, default: Date.now },
  updated: { type: Date, default: Date.now }
}, {
  collection: "users"
});

// Configure Passport Local Mongoose plugin to automatically handle password hashing/salting
userSchema.plugin(passportLocalMongoose, {
  missingPasswordError: "Wrong or missing password"
});

module.exports = mongoose.model('User', userSchema);