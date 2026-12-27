require("dotenv").config();

const crypto = require("crypto");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("./models/User");
const Patient = require("./models/Patient");

// Safe to run repeatedly: existing accounts are left exactly as they are
// (including any password changed since), missing ones are created.
// The initial password for new staff accounts comes from SEED_PASSWORD in
// .env -- it is never hard-coded here.
const DEFAULT_PASSWORD = process.env.SEED_PASSWORD;

if (!DEFAULT_PASSWORD || DEFAULT_PASSWORD.length < 12) {
    console.error("Set SEED_PASSWORD in .env (at least 12 characters) before seeding.");
    process.exit(1);
}

const STAFF = [
    { name: "Dr. Sharma", email: "doctor@retinex.com", role: "doctor" },
    { name: "Dr. Patel", email: "doctor2@retinex.com", role: "doctor" },
    { name: "Technician", email: "tech@retinex.com", role: "technician" },
    { name: "Admin", email: "admin@retinex.com", role: "admin" }
];

// Optional demo patient so the patient portal can be signed into straight
// away. Only created when SEED_PATIENT_PHONE (10 digits) is set in .env.
const SEED_PATIENT_PHONE = (process.env.SEED_PATIENT_PHONE || "").replace(/\D/g, "");
const DEMO_PATIENT = SEED_PATIENT_PHONE.length === 10
    ? { name: "Ramesh Kumar", age: 58, phone: SEED_PATIENT_PHONE }
    : null;

const seed = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, 12);

        let firstDoctor = null;

        for (const s of STAFF) {
            let user = await User.findOne({ email: s.email });

            if (user) {
                console.log(`exists   ${s.role.padEnd(10)} ${s.email}`);
            } else {
                user = await User.create({ ...s, password: hashedPassword });
                console.log(`created  ${s.role.padEnd(10)} ${s.email}`);
            }

            if (s.role === "doctor" && !firstDoctor) firstDoctor = user;
        }

        const existingPatient = DEMO_PATIENT
            ? await Patient.findOne({ phone: DEMO_PATIENT.phone })
            : null;

        if (!DEMO_PATIENT) {
            console.log("skipped  patient    (SEED_PATIENT_PHONE not set)");
        } else if (existingPatient) {
            console.log("exists   patient    (demo)");
        } else {
            await Patient.create({
                patient_id: crypto.randomUUID(),
                user_id: firstDoctor._id,
                ...DEMO_PATIENT
            });
            console.log("created  patient    (demo)");
        }

        console.log("\nNew staff accounts use SEED_PASSWORD from .env.");
    } catch (error) {
        console.error("Error seeding:", error.message);
    } finally {
        await mongoose.connection.close();
    }
};

seed();
