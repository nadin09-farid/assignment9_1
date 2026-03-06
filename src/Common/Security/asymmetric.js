import forge from "node-forge";

export function generateKeyPair(){

    const keypair = forge.pki.rsa.generateKeyPair(2048);

    return {
        publicKey: forge.pki.publicKeyToPem(keypair.publicKey),
        privateKey: forge.pki.privateKeyToPem(keypair.privateKey)
    };
}

export function encryptData(publicKey , data){

    const pub = forge.pki.publicKeyFromPem(publicKey);

    return forge.util.encode64(pub.encrypt(data));
}

export function decryptData(privateKey , encryptedData){

    const priv = forge.pki.privateKeyFromPem(privateKey);

    return priv.decrypt(forge.util.decode64(encryptedData));
}