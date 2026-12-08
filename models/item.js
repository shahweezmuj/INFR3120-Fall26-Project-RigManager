// SOURCE: From original RigManager inventory fields & Mongoose Schema patterns
//

const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: { 
    type: String, 
    required: true, 
    enum: ["CPU", "GPU", "Motherboard", "RAM", "Storage", "PSU", "Case", "Cooler"] 
  },
  cost: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1, default: 1 },
  condition: { type: String, default: "Used" }
}, {
  timestamps: true,
  collection: "items"
});

module.exports = mongoose.model('Item', itemSchema);