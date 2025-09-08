const mongoose = require('mongoose');

/*
 * OrgMembership schema
 *
 * Links users to organisations. A user can have a role within an
 * organisation, such as admin or member. OrgAdmin corresponds to
 * organisation-level administrators who can create jobs on behalf of the
 * organisation.
 */
const OrgMembershipSchema = new mongoose.Schema(
  {
    organisation: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['admin', 'member'], default: 'member' },
    joinedAt: { type: Date, default: Date.now },
  },
  { collection: 'orgmemberships', indexes: [ { fields: { organisation: 1, user: 1 }, options: { unique: true } } ] }
);

module.exports = mongoose.model('OrgMembership', OrgMembershipSchema);