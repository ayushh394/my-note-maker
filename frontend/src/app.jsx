
import React from "react";
import { Routes, Route } from "react-router-dom";

import Navigation from "../frontend/src/components/Navigation.jsx";
import Home from "../frontend/src/pages/home.jsx";
import Login from "../frontend/src/pages/login.jsx";
import Signup from "../frontend/src/pages/signup.jsx";
import Profile from "../frontend/src/pages/profile.jsx";

function App() {
  return (
    <>
      {/*<Navigation />*/}

      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/home" element={<Home />} />
        <Route path="*" element={<h1>404 - Page Not Found</h1>} />
      </Routes>
    </>
  );
}

export default App;
