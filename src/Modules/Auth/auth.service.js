import jwt from "jsonwebtoken";
import { ENCRYPTION_KEY, TOKEN_SIGNATURE_ADMIN_ACCESS, TOKEN_SIGNATURE_ADMIN_REFRESH, TOKEN_SIGNATURE_USER_ACCESS, TOKEN_SIGNATURE_USER_REFRESH } from "../../../config/config.service.js";
import { conflictException, notFoundException } from "../../Common/Response/response.js";
import { compareOperation, hashOperation } from "../../Common/Security/hash.js";
import UserModel from "../../DB/Models/User.Model.js";
import * as DBRepo from '../../DB/db.repository.js';
import CryptoJS from "crypto-js";
import { RoleEnum } from "../../Common/Enums/user.enum.js";
import { generateToken, getSignature } from "../../Common/Security/token.js";
import { TokenType } from "../../Common/Enums/token.enum.js";
import { sendEmail } from "../../Common/Service/email.service.js";
import { decryptData, encryptData, generateKeyPair } from "../../Common/Security/asymmetric.js";

export async function signup(bodyData) {
    const { email } = bodyData;

    const isEmail = await DBRepo.findOne({
        model: UserModel,
        filters: { email },
    });

    if (isEmail) {
        return conflictException("Email already exists");
    }

    bodyData.password = await hashOperation({ plainText: bodyData.password });

    const phoneEncrypted = CryptoJS.AES.encrypt(
        bodyData.phone,
        ENCRYPTION_KEY,
    );

    bodyData.phone = phoneEncrypted;

    // generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    const hashedOtp = await hashOperation({ plainText: otp });

    bodyData.otp = hashedOtp;
    bodyData.otpExpires = Date.now() + 10 * 60 * 1000;


    const result = await DBRepo.create({
        model: UserModel,
        insertedData: bodyData,
    });

    // send email
    await sendEmail({
        to: email,
        subject: "Verify your email",
        text: `Your OTP code is: ${otp}`
    });

       // asymmetric usage : 
    const { publicKey, privateKey } = generateKeyPair();

    const encrypted = encryptData(publicKey, bodyData.phone);

    const decrypted = decryptData(privateKey, encrypted);

    console.log("Encrypted:", encrypted);
    console.log("Decrypted:", decrypted);

    return { message: "Signup successful, check your email for OTP", result };


};

export async function verifyOTP(bodyData) {

    const { email, otp } = bodyData;

    const user = await DBRepo.findOne({
        model: UserModel,
        filters: { email }
    });

    if (!user) {
        return notFoundException("User not found");
    }

    if (Date.now() > user.otpExpires) {
        return conflictException("OTP expired");
    }

    const isMatch = await compareOperation({
        plainValue: otp,
        hashedValue: user.otp
    });

    if (!isMatch) {
        return conflictException("Invalid OTP");
    }

    user.confirmEmail = true;
    user.otp = null;
    user.otpExpires = null;

    await user.save();

    return { message: "Email verified successfully" };
}

export async function login(bodyData, url) {

    const { email, password } = bodyData;

    const user = await DBRepo.findOne({ model: UserModel, filters: { email } });

    if (!user) {
        return notFoundException("Invalid INFO");
    }

    const isPasswordValid = await compareOperation({
        plainValue: password,
        hashedValue: user.password,
    });

    if (!isPasswordValid) {
        return notFoundException("Invalid INFO");
    }


    const { accessSignature, refreshSignature } = getSignature(user.role);

    const access_token = generateToken({
        signature: accessSignature,
        options: {
            audience: [user.role, TokenType.access],
            expiresIn: 60 * 15,
            subject: user._id.toString(),
        },
    });

    const refresh_token = generateToken({
        signature: refreshSignature,
        options: {
            audience: [user.role, TokenType.refresh],
            expiresIn: "1y",
            subject: user._id.toString(),
        },
    });
    //    , {
    //     noTimestamp : true,
    //     subject: user._id.toString() ,
    //     expiresIn : 30,
    //     notBefore : 30,
    //     issuer : url , 
    //     audience: ['order_server' , 'email_server'],    
    // }



    return { access_token, refresh_token };

}