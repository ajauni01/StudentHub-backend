const mongoose = require('mongoose');

// Simple user schema. In a real application you'd have password hashing and
// authentication logic; here we only store identity and role. The role field
// determines what parts of the app the user can access (e.g. student vs
// organisation admin). Use enumerated strings for clarity.

/*
 * User schema
 *
 * In addition to basic identity information (name and email), a user may
 * optionally include academic and professional metadata. These fields
 * enable richer matchmaking and discovery features throughout the app.
 *
 * - `major`: The user's field of study (e.g. "Computer Science").
 * - `interests`: A list of topics the user cares about (e.g. ["AI", "UX"]).
 * - `internshipCompany`: If the user is currently interning, the company name.
 * - `graduationYear`: Year the user graduated (used for alumni records).
 * - `role`: Determines the user's capabilities within the platform. We
 *   include a dedicated `alumni` role to support the alumni connector.
 */
const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    role: {
      type: String,
      enum: ['student', 'orgAdmin', 'superAdmin', 'alumni'],
      default: 'student',
    },
    major: { type: String },
    interests: { type: [String], default: [] },
    internshipCompany: { type: String },
    graduationYear: { type: Number },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'users' }
);

module.exports = mongoose.model('User', UserSchema);