import React, { useState } from "react";
import { Link } from "react-router-dom";
import styles from "./login.module.css";

const SERVER =
  import.meta.env.VITE_API_URL || "http://localhost:5001";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      alert("Please enter email and password");
      return;
    }

    try {
      const response = await fetch(
        `${SERVER}/api/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Login failed!");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      alert("Login successful!");
      window.location.href = "/home";

    } catch (error) {
      console.error("Login error:", error);
      alert("Backend connection failed. Please check the server.");
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.loginCard}>

        <div className={styles.logo}>MyNoteMaker</div>

        <h1>Welcome Back!</h1>

        <p className={styles.subtitle}>
          Login to continue to your account
        </p>

        <form onSubmit={handleSubmit} autoComplete="off">

          {/* Email */}
          <div className={styles.formGroup}>
            <label htmlFor="email">
              Email Address
            </label>

            <input
              id="email"
              type="email"
              name="login-email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="off"
              required
            />
          </div>

          {/* Password */}
          <div className={styles.formGroup}>
            <label htmlFor="password">
              Password
            </label>

            <div className={styles.passwordBox}>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="login-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                className={styles.showButton}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {/* Remember Me and Forgot Password */}
          <div className={styles.options}>

            <label className={styles.remember}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) =>
                  setRememberMe(e.target.checked)
                }
              />

              Remember me
            </label>

            <Link to="/forgot-password">
              Forgot password?
            </Link>

          </div>

          {/* Login Button */}
          <button
            type="submit"
            className={styles.loginButton}
          >
            Login
          </button>

        </form>

        {/* Signup Link */}
        <p className={styles.signup}>
          Don't have an account?{" "}
          <Link to="/signup">
            Sign up
          </Link>
        </p>

      </div>
    </div>
  );
}