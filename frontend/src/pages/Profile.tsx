import { useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  Globe,
  LockKeyhole,
  Save,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import type { User } from "../types";

interface ProfileResponse {
  success: boolean;
  message: string;
  user: User;
}

function Profile() {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currency, setCurrency] = useState("INR");

  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Load logged-in user's information.
  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setCurrency(user.currency || "INR");
    }
  }, [user]);

  // Save profile changes.
  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSuccessMessage("");
    setErrorMessage("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2 || trimmedName.length > 50) {
      setErrorMessage("Name must contain between 2 and 50 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.patch<ProfileResponse>(
        "/auth/profile",
        {
          name: trimmedName,
          email: trimmedEmail,
          currency,
        }
      );

      updateUser(response.data.user);

      setSuccessMessage("Your profile has been updated successfully.");
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "response" in error
      ) {
        const apiError = error as {
          response?: {
            data?: {
              message?: string;
              errors?: { message: string }[];
            };
          };
        };

        const validationMessage = apiError.response?.data?.errors?.[0]?.message;

        setErrorMessage(
          validationMessage ||
            apiError.response?.data?.message ||
            "Unable to update profile. Please try again."
        );
      } else {
        setErrorMessage("Unable to connect to the server. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-page">
      {/* Header */}

      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p>Manage your personal information and account preferences.</p>
        </div>
      </div>

      <form onSubmit={handleSave}>
        {/* Profile Information */}

        <div className="profile-card">
          <div className="profile-section-header">
            <div className="profile-avatar">
              <UserRound size={35} />
            </div>

            <div>
              <h2>Personal Information</h2>
              <p>Update your personal details below.</p>
            </div>
          </div>

          <div className="profile-form">
            <div className="profile-form-group">
              <label htmlFor="profile-name">Full Name</label>

              <div className="profile-input-wrapper">
                <UserRound size={18} />

                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your full name"
                  minLength={2}
                  maxLength={50}
                  required
                />
              </div>
            </div>

            <div className="profile-form-group">
              <label htmlFor="profile-email">Email Address</label>

              <div className="profile-input-wrapper">
                <Mail size={18} />

                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email"
                  required
                />
              </div>
            </div>
          </div>
        </div>

        {/* Currency Preferences */}

        <div className="profile-card">
          <div className="profile-section-heading">
            <div className="profile-setting-icon">
              <Globe size={22} />
            </div>

            <div>
              <h2>Currency Preferences</h2>
              <p>Select your preferred display currency.</p>
            </div>
          </div>

          <div className="profile-form-group currency-group">
            <label htmlFor="profile-currency">Default Currency</label>

            <select
              id="profile-currency"
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
            >
              <option value="INR">INR - Indian Rupee (₹)</option>
              <option value="USD">USD - US Dollar ($)</option>
              <option value="EUR">EUR - Euro (€)</option>
              <option value="GBP">GBP - British Pound (£)</option>
            </select>
          </div>
        </div>

        {/* Account Settings */}

        <div className="profile-card">
          <div className="profile-section-heading">
            <div className="profile-setting-icon">
              <LockKeyhole size={22} />
            </div>

            <div>
              <h2>Account Settings</h2>
              <p>Manage your account security.</p>
            </div>
          </div>

          <div className="profile-security-option">
            <div>
              <h3>Password</h3>
              <p>Change your account password.</p>
            </div>

            <span style={{ color: "#64748b", fontSize: 13 }}>
              Password management coming soon
            </span>
          </div>
        </div>

        {/* Success and Error Messages */}

        {successMessage && (
          <div
            role="status"
            style={{
              padding: "12px 16px",
              marginTop: 15,
              borderRadius: 8,
              backgroundColor: "#dcfce7",
              color: "#166534",
              fontSize: 14,
            }}
          >
            {successMessage}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            style={{
              padding: "12px 16px",
              marginTop: 15,
              borderRadius: 8,
              backgroundColor: "#fee2e2",
              color: "#991b1b",
              fontSize: 14,
            }}
          >
            {errorMessage}
          </div>
        )}

        {/* Save Button */}

        <div className="profile-actions">
          <button
            type="submit"
            className="profile-save-btn"
            disabled={saving}
          >
            <Save size={18} />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default Profile;