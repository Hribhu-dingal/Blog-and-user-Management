const User = require('../model/user')
const Blog = require('../model/blog')
const EmailVerificationModel = require('../model/otp')
const sendEmailVerificationOTP = require('../helper/sendEmail')
const transporter = require('../config/emailConfig')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')


class UserController {

    async registerPage(req, res) {
        res.render('Register', {
            title: 'Registration Page',
            message: req.flash('message')
        })
    }

    async registerUser(req, res) {
        try {

            const { name, email, phone, password } = req.body

            if (!name || !email || !phone || !password) {
                req.flash('message', 'All input fields required')
                return res.redirect('/register')
            }

            const existsUser = await User.findOne({ email })
            if (existsUser) {
                req.flash('message', 'Email already exists')
                return res.redirect('/register')
            }

            const salt = await bcrypt.genSalt(10);
            const hashPassword = await bcrypt.hash(password, salt);

            const user = await User({
                name, email, phone, password: hashPassword
            })

            await user.save()
            sendEmailVerificationOTP(req, user)

            if (user) {
                req.flash('message', "User data created successfully")
                return res.redirect('/verify-otp-page')
            } else {
                req.flash('message', "failed to register")
                return res.redirect('/register')
            }
        }
        catch (error) {
            console.log(error);
        }
    }

    //verify otp form
    async verifyotpPage(req, res) {
        try {
            res.render('VerifyOTP', {
                title: 'OTP Verification page',
                message: req.flash('message')
            })
        } catch (error) {
            console.error(error);
        }
    }

    //email verify
    async verifyotp(req, res) {
        try {
            const { email, otp } = req.body

            // Check if all required fields are provided
            if (!email || !otp) {
                req.flash('message', "All field are required")
                return res.redirect('/verify-otp-page')
            }
            const existingUser = await User.findOne({ email });

            // Check if email doesn't exists
            if (!existingUser) {
                req.flash('message', "Email does not exist")
                return res.redirect('/verify-otp-page')
            }

            // Check if email is already verified
            if (existingUser.is_verified) {
                req.flash('message', "Email is already verified")
                return res.redirect('/verify-otp-page')
            }
            // Check if there is a matching email verification OTP
            const emailVerification = await EmailVerificationModel.findOne({ userId: existingUser._id, otp });
            if (!emailVerification) {
                if (!existingUser.is_verified) {
                    // console.log(existingUser);
                    await sendEmailVerificationOTP(req, existingUser);
                    req.flash('message', "Invalid OTP, new OTP sent to your email")
                    return res.redirect('/verify-otp-page')
                }
                req.flash('message', "Invalid OTP")
                return res.redirect('/verify-otp-page')
            }

            // Check if OTP is expired
            const currentTime = new Date()
            // 15 * 60 * 1000 calculates the expiration period in milliseconds(15 minutes).
            const expirationTime = new Date(emailVerification.createdAt.getTime() + 15 * 60 * 1000)

            if (currentTime > expirationTime) {
                // OTP expired, send new OTP
                await sendEmailVerificationOTP(req, existingUser);
                req.flash('message', "OTP expired, new OTP sent to your email")
                return res.redirect('/verify-otp-page')
            }

            //if OTP is valid and not expired, mark email as verified
            existingUser.is_verified = true
            await existingUser.save()

            // Delete email verification document
            await EmailVerificationModel.deleteMany({ userId: existingUser._id })
            req.flash('message', "Email verified successfully")
            return res.redirect('/login')


        } catch (error) {
            console.error(error);
        }

    }

    async loginPage(req, res) {
        res.render('Login', {
            title: 'Login Page',
            message: req.flash('message')
        })
    }


    async loginUser(req, res) {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                req.flash('message', 'All input fields is required')
                return res.redirect('/login')
            }

            const user = await User.findOne({ email });

            if (!user) {
                req.flash('message', 'User not found')
                return res.redirect('/login')
            }

            const isMatchPassword = bcrypt.compare(password, user.password)
            if (!isMatchPassword) {
                req.flash('message', 'invalid password');
                return res.redirect('/login')

            }

            if (!user.is_verified) {
                req.flash('message', 'Email not verified, OTP sent to your email')
                sendEmailVerificationOTP(req, user)
                return res.redirect('/verify-otp-page')
            }

            if (user.role === 'user') {
                const token = jwt.sign({
                    _id: user._id,
                    name: user.name,
                    email: user.email
                }, process.env.JWT_SECRET_KEY, { expiresIn: "30d" })

                if (token) {
                    res.cookie('userToken', token)
                    req.flash('message', 'Login successfull')
                    res.redirect('/user-dashboard')
                }
            } else if (user.role === 'admin') {
                const token = jwt.sign({
                    _id: user._id,
                    name: user.name,
                    email: user.email
                }, process.env.JWT_SECRET_KEY, { expiresIn: "30d" })

                if (token) {
                    res.cookie('adminToken', token)
                    req.flash('message', 'login successfully')
                    res.redirect('/admin-dashboard')
                }

            } else {
                req.flash('message', 'you are not admin')
                return res.redirect('/login')
            }
        } catch (error) {
            console.log(error)

        }
    }


    async UserDashboard(req, res) {
        try {
            const userBlogs = await Blog.find({})

            res.render('UserDashboard', {
                title: "User Dashboard",
                data:userBlogs,
            })
        } catch (err) {
            console.error(err);
        }
    }

    async getAllUsers(req, res) {
        try {
            const users = await User.find()
            res.render('UserList', {
                title: "User list",
                message : req.flash('message'),
                users
            })
        }
        catch (error) {
            console.log(error)
        }
    }

    async updateUserPage(req, res) {
        try {
            const userData = await User.findById(req.params.id);

            if (userData) {
                res.render('User_edit', {
                    title: 'User Edit Page',
                    message: req.flash('message'),
                    userData
                })
            }
            else {
                res.redirect('/')
            }
        }
        catch (error) {
            console.log(error);

        }
    }


    async updateUser(req, res) {
        try {

            const id = req.params.id;
            const userData = await User.findById(id);
            if (!userData) {
                res.redirect('/user/edit' + id);
            }

            const updatedUser = await User.findByIdAndUpdate(id,req.body)

            res.redirect('/get/all-users');

        } catch (error) {
            console.log(error);
        }
    }

    async deleteUser(req, res) {
        try {

            const id = req.params.id;
            const userData = await User.findById(id);
           
            if (userData){
                await User.findByIdAndDelete(id);
            }
            res.redirect('')

        } catch (error) {
            console.log(error);
        }
    }

    async adminDashboard(req, res) {
        try {
            res.render('AdminDashboard', {
                title: "Admin Dashboard",
            })
        } catch (err) {
            console.error(err);
        }
    }

    async logout(req, res) {
        res.clearCookie('userToken')
        res.redirect('/login')
    }

}

module.exports = new UserController()