const mongoose = require('mongoose');

/*
 * Job schema
 *
 * Represents a job listing on StudentHub. Jobs may be hourly irregular
 * positions, volunteering opportunities, internships, or other types. The
 * `type` field distinguishes between categories. Jobs can optionally be
 * associated with an organisation (e.g. dorm or club). The postedBy
 * reference links to the user who created the job.
 */

const JobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    type: {
      type: String,
      enum: [
        'hourly',
        'volunteer',
        'internship',
        'housing',
        'mate',
        'fellowIntern',
        'alumni',
        'book',
      ],
      required: true,
    },
    organisation: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization' },
    location: { type: String },
    payRate: { type: Number },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    postedAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
    meta: { type: mongoose.Schema.Types.Mixed },

    /**
     * An array of applications associated with this job. Each entry records
     * the applicant's user ID, an optional note, and the timestamp when
     * they applied. Keeping applications on the job document simplifies
     * retrieval of applicants per job. In larger deployments this could
     * instead be a separate collection to reduce document size growth.
     */
    applications: [
      {
        applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        note: { type: String },
        appliedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { collection: 'jobs' }
);

module.exports = mongoose.model('Job', JobSchema);