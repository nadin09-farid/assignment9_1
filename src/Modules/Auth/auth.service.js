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

    const result = await DBRepo.create({
        model: UserModel,
        insertedData: bodyData,
    });
    return result;

};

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


    const {accessSignature , refreshSignature} = getSignature(user.role);

    const access_token = generateToken({
        signature : accessSignature , 
        options: {
            audience : [user.role , TokenType.access] , 
            expiresIn : 60 * 15,
            subject : user._id.toString(),
    },  
    });

    const refresh_token = generateToken({
        signature : refreshSignature , 
        options: {
            audience : [user.role , TokenType.refresh] , 
            expiresIn : "1y",
            subject : user._id.toString(),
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
    


    return {access_token , refresh_token};

}