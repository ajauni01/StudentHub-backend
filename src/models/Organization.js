const mongoose = require('mongoose');

/*
 * Organisation schema
 *
 * Represents a group within StudentHub (e.g. a club, dorm, or department).
 * Organisations can create job posts restricted to their members. Users can
 * become members via the OrgMembership model. The slug allows for human
 * friendly URLs if needed.
 */

const OrganizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
    slug: { type: String, required: true, unique: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'organizations' }
);

module.exports = mongoose.model('Organization', OrganizationSchema);