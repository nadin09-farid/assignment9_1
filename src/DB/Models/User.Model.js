import mongoose from "mongoose";
import { type } from "node:os";
import { GenderEnum, RoleEnum } from "../../Common/Enums/user.enum.js";

const userSchema = new mongoose.Schema(
    {
        userName: {
            type: String,
            required: true,
        },
        email: {
            type: String,
            unique: true,
            required: true,
        },
        password: {
            type: String,
            required: true,
        },
        phone: String,
        DOB: Date,
        gender: {
            type: String,
            enum: Object.values(GenderEnum),
            default: GenderEnum.Male,
        },
        role: {
            type: String,
            enum: Object.values(RoleEnum),
            default: RoleEnum.User,
        },
        confirmEmail: {
            type: Boolean,
            default: false,
        },

        otp: String,
        otpExpires: Date,

    },
    {
        timestamps: true,
    },
);

const UserModel = mongoose.model("User", userSchema);
export default UserModel;