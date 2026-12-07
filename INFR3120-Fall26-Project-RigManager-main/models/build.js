// SOURCE: From RigManager part 1 build planner fields & Mongoose Schema patterns
//

const mongoose = require('mongoose');

const buildPartSchema = new mongoose.Schema({
  inventoryItemId: { type: String },
  name: { type: String, required: true },
  category: { type: String, required: true },
  cost: { type: Number, required: true }
});

const buildSchema = new mongoose.Schema({
  name: { type: String, required: true, default: "Custom PC" },
  cost: { type: Number, required: true, min: 0 },
  askingPrice: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["In Stock", "Sold", "Returned"], default: "In Stock" },
  actualSalePrice: { type: Number, default: 0 },
  componentsReturned: { type: Boolean, default: false },
  parts: [buildPartSchema]
}, {
  timestamps: true,
  collection: "builds"
});

module.exports = mongoose.model('Build', buildSchema);