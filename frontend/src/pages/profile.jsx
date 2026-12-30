
import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "http://localhost:5001";
const MAX_FILE_SIZE = 50 * 1024 * 1024;

export default function Profile() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const token = localStorage.getItem("token");

  const [user, setUser] = useState(null);
  const [photo, setPhoto] = useState("");
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      navigate("/", { replace: true });
      return;
    }

    fetchProfile();
  }, [token, navigate]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${API}/api/auth/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load profile.");
      }

      setUser(data.user);
      setPhoto(data.user.profilePhoto || "");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoSelect = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Please select a JPG, PNG or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setMessage("Image size must be less than 50 MB.");
      event.target.value = "";
      return;
    }

    setPreview(URL.createObjectURL(file));
    setMessage("");

    uploadPhoto(file);
  };

  const uploadPhoto = async (file) => {
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("profilePhoto", file);

      const response = await fetch(
        `${API}/api/auth/profile/photo`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Photo upload failed.");
      }

      setPhoto(data.profilePhoto);
      setPreview("");
      setMessage("Profile photo successfully updated!");

      await fetchProfile();
    } catch (error) {
      setPreview("");
      setMessage(error.message);
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/", { replace: true });
  };

  const avatarSource = preview
    ? preview
    : photo
      ? `${API}${photo}`
      : "";

  if (loading) {
    return <div style={styles.center}>Loading profile...</div>;
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>

        <button
          style={styles.backButton}
          onClick={() => navigate("/home")}
        >
          ← Back to Workspace
        </button>

        <div style={styles.heading}>
          <h1>My Profile</h1>
          <p>Manage your personal information</p>
        </div>

        <div style={styles.avatarSection}>
          <div style={styles.avatar}>
            {avatarSource ? (
              <img
                src={avatarSource}
                alt="Profile"
                style={styles.avatarImage}
              />
            ) : (
              <span>
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </span>
            )}
          </div>

          <h2>{user?.name}</h2>
          <p>{user?.email}</p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoSelect}
            style={{ display: "none" }}
          />

          <button
            style={{
              ...styles.uploadButton,
              opacity: uploading ? 0.6 : 1,
              cursor: uploading ? "not-allowed" : "pointer",
            }}
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? "Uploading..." : "Change Profile Photo"}
          </button>

          <small style={styles.hint}>
            JPG, PNG or WEBP · Maximum 50 MB
          </small>
        </div>

        {message && (
          <p style={styles.message} role="status">
            {message}
          </p>
        )}

        <div style={styles.info}>
          <h3>Personal Information</h3>

          <label>Full Name</label>
          <div style={styles.infoBox}>
            {user?.name}
          </div>

          <label>Email Address</label>
          <div style={styles.infoBox}>
            {user?.email}
          </div>
        </div>

        <button
          style={styles.logoutButton}
          onClick={logout}
        >
          Log Out
        </button>

      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f5f3ff",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "25px",
    fontFamily: "Inter, Arial, sans-serif",
  },

  card: {
    background: "#fff",
    width: "100%",
    maxWidth: "520px",
    padding: "30px",
    borderRadius: "22px",
    boxShadow: "0 12px 40px rgba(65, 40, 120, 0.10)",
  },

  backButton: {
    border: "none",
    background: "transparent",
    color: "#7046c7",
    cursor: "pointer",
    fontSize: "14px",
  },

  heading: {
    textAlign: "center",
    marginTop: "15px",
  },

  avatarSection: {
    textAlign: "center",
    marginTop: "30px",
  },

  avatar: {
    width: "125px",
    height: "125px",
    borderRadius: "50%",
    background: "#eee7ff",
    color: "#7046c7",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "48px",
    fontWeight: "700",
    overflow: "hidden",
    margin: "0 auto 15px",
  },

  avatarImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },

  uploadButton: {
    display: "block",
    margin: "20px auto 8px",
    padding: "12px 22px",
    border: "none",
    borderRadius: "10px",
    background: "#7046c7",
    color: "white",
    cursor: "pointer",
    fontWeight: "600",
  },

  hint: {
    color: "#888",
  },

  message: {
    textAlign: "center",
    color: "#7046c7",
    marginTop: "18px",
  },

  info: {
    marginTop: "30px",
  },

  infoBox: {
    padding: "13px",
    background: "#f8f6fc",
    border: "1px solid #eee8f7",
    borderRadius: "9px",
    margin: "8px 0 18px",
    color: "#444",
  },

  logoutButton: {
    width: "100%",
    padding: "13px",
    border: "none",
    borderRadius: "10px",
    background: "#fcecec",
    color: "#c03939",
    cursor: "pointer",
    fontWeight: "600",
    marginTop: "20px",
  },

  center: {
    padding: "50px",
    textAlign: "center",
  },
};
