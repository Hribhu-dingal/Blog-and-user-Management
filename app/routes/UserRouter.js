const express = require('express')
const UserController = require('../controller/UserController')
const {adminAuth, userAuth} = require('../middleware/auth')
const router = express.Router()


//registration page
router.get('/register',UserController.registerPage)
router.post('/register/user',UserController.registerUser)

// Verify otp
router.get('/verify-otp-page',UserController.verifyotpPage)
router.post('/verify-otp',UserController.verifyotp)

//login page
router.get('/login',UserController.loginPage)
router.post('/login/user',UserController.loginUser)

// dashboard
router.get('/user-dashboard',userAuth,UserController.UserDashboard)

// get all users
router.get('/get/all-users',adminAuth,UserController.getAllUsers)


// update user
router.get('/user/edit/:id',adminAuth,UserController.updateUserPage)
router.post('/user/update/:id',adminAuth,UserController.updateUser)

// delete user
router.get('/user/delete/:id',adminAuth,UserController.deleteUser)

// admin dashboard
router.get('/admin-dashboard',adminAuth,UserController.adminDashboard)

// logout
router.get('/logout',UserController.logout)


module.exports = router