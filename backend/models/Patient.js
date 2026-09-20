// models/Patient.js
// Minimal patient record -- just enough to identify a patient and list
// them for the review queue, not a full EHR.

const mongoose = require("mongoose");

const { Schema } = mongoose;

const PatientSchema = new Schema(
    {
        // UUID, same convention as image_id/visit_id elsewhere in this
        // backend (plain string ids, not Mongo ObjectIds).
        patient_id: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },

        // The doctor who added this patient.
        user_id: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        name: {
            type: String,
            required: true,
            trim: true,
        },

        age: {
            type: Number,
            required: true,
        },

        created_at: {
            type: Date,
            required: true,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Patient", PatientSchema);
