import express from 'express';
import * as authService from './auth.service.js';
import { successResponse } from '../../Common/Response/response.js';

const authRouter = express.Router();


authRouter.get('/' , (req , res) => {
    return res.json({msg : "User Page"});
});

authRouter.post('/signup' , async (req , res) => {
    const result = await authService.signup(req.body);
    return successResponse({res , statusCode: 201 , data: result});
}) ;

authRouter.post('/verify-otp', async (req , res) => {

    const result = await authService.verifyOTP(req.body);

    return successResponse({res , statusCode: 200 , data: result});

});


authRouter.post('/login' , async (req , res) => {
    const result = await authService.login(req.body , `${req.protocol}://${req.host}`);
    return successResponse({res , statusCode: 201 , data: result});
}) ;

export default authRouter;