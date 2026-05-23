const mongoose = require("mongoose");

const USER_TYPES = ["customer", "admin"];

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    user_type: {
      type: String,
      required: true,
      enum: USER_TYPES,
    },
    address: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true },
);

function omitPassword(_doc, ret) {
  if (ret.password != null) delete ret.password;
  return ret;
}

userSchema.set("toJSON", {
  virtuals: true,
  transform: omitPassword,
});
userSchema.set("toObject", {
  virtuals: true,
  transform: omitPassword,
});

const User = mongoose.models.User || mongoose.model("User", userSchema);

module.exports = { User, USER_TYPES };
