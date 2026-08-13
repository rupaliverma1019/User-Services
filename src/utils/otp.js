const generateOTP = () => {
    return Math.floor(100000 + Math.random()* 900000).toString()
}


const getOTPExpiry = () =>{
    const expiry = new Date()
    expiry.setMinutes(expiry.getMinutes + 5)
    return expiry;
}

module.exports = {
    generateOTP,
    getOTPExpiry,
}