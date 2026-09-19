require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("./models/User");

const seedUser = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const hashedPassword = await bcrypt.hash(
            "RetinEx@2026",
            12
        );

        const user = await User.create({
            name: "RetinEx Doctor",
            email: "doctor@retinex.com",
            password: hashedPassword,
            role: "doctor"
        });

        console.log("Doctor user created:");
        console.log(user.email);

    } catch (error) {
        console.error("Error creating user:", error.message);
    } finally {
        await mongoose.connection.close();
    }
};

seedUser();