// SOURCE GROUNDING: Derived from part 1 & Lecture on Bonus Assignment
//

const express = require("express");
const path = require("path");
const session = require("express-session");
const passport = require("passport");
const flash = require("connect-flash");
const connectDB = require("./config/db");
const User = require("./models/user");
const router = require("./controllers/index");

require("dotenv").config();

// Connect to MongoDB Atlas
connectDB();

const app = express();
const PORT = process.env.PORT || 3000;

// Configure EJS View Engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Middleware Setup
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Express Session Setup
app.use(session({
  secret: process.env.SESSION_SECRET || "RigManagerSecretKey",
  saveUninitialized: false,
  resave: false
}));

// Initialize Flash Messages & Passport
app.use(flash());
app.use(passport.initialize());
app.use(passport.session());

// Passport Strategy Configuration
passport.use(User.createStrategy());
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Global Locals Middleware for Views (Exposes session user & messages)
app.use((req, res, next) => {
  res.locals.user = req.user || null;
  res.locals.displayName = req.user ? req.user.displayName : "";
  res.locals.message = req.flash("error") || req.flash("info") || "";
  next();
});

// Application Routes
app.use("/", router);

// 404 Error Handler
app.use((req, res) => {
  res.status(404).render("error", { 
    title: "Page Not Found", 
    message: "The page you requested could not be found." 
  });
});

app.listen(PORT, () => console.log(`RigManager running on port ${PORT}`));