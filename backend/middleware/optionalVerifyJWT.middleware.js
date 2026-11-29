import jwt from "jsonwebtoken";

const optionalVerifyJWT = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1] || req.cookies?.jwt;

  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET_KEY);
    } catch {
      req.user = undefined;
    }
  }

  next();
};

export default optionalVerifyJWT;