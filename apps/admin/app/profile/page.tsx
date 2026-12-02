"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Select, { StylesConfig } from "react-select";
import { useAuth } from "@/context/AuthContext";
import {
  updateProfileApi,
  uploadAvatarApi,
  changePasswordApi,
  resolveMediaUrl,
} from "@/services/auth";
import {
  LocationOption,
  getDivisions,
  getDistricts,
  getThanas,
} from "@/services/users";

type SelectOption = { value: string; label: string };

const locationSelectStyles: StylesConfig<SelectOption, false> = {
  control: (base, state) => ({
    ...base,
    minHeight: "40px",
    borderRadius: "0.5rem",
    backgroundColor: state.isDisabled ? "#f8fafc" : "#ffffff",
    borderColor: state.isFocused ? "#0d6efd" : "#cbd5e1",
    boxShadow: state.isFocused ? "0 0 0 3px rgba(13, 110, 253, 0.14)" : "none",
    transition: "border-color 0.15s ease, box-shadow 0.15s ease",
    cursor: state.isDisabled ? "not-allowed" : "pointer",
    "&:hover": {
      borderColor: state.isFocused ? "#0d6efd" : "#94a3b8",
    },
  }),
  valueContainer: (base) => ({
    ...base,
    padding: "2px 10px",
    fontSize: "0.875rem",
  }),
  input: (base) => ({
    ...base,
    margin: 0,
    padding: 0,
    color: "#0f172a",
  }),
  singleValue: (base, state) => ({
    ...base,
    color: state.isDisabled ? "#64748b" : "#0f172a",
    fontWeight: 500,
  }),
  placeholder: (base) => ({
    ...base,
    color: "#94a3b8",
    fontWeight: 400,
  }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base, state) => ({
    ...base,
    padding: "6px 8px",
    color: state.isFocused ? "#0d6efd" : "#64748b",
    transition: "color 0.15s ease, transform 0.15s ease",
    transform: state.selectProps.menuIsOpen ? "rotate(180deg)" : "rotate(0deg)",
  }),
  clearIndicator: (base) => ({
    ...base,
    padding: "6px 4px",
    color: "#94a3b8",
    "&:hover": { color: "#dc3545" },
  }),
  menu: (base) => ({
    ...base,
    marginTop: "6px",
    borderRadius: "0.625rem",
    border: "1px solid #e2e8f0",
    backgroundColor: "#ffffff",
    boxShadow:
      "0 12px 28px -6px rgba(15, 23, 42, 0.14), 0 4px 10px -4px rgba(15, 23, 42, 0.06)",
    overflow: "hidden",
    zIndex: 1050,
  }),
  menuList: (base) => ({
    ...base,
    padding: "4px",
    maxHeight: "220px",
  }),
  option: (base, state) => ({
    ...base,
    borderRadius: "0.375rem",
    fontSize: "0.875rem",
    padding: "8px 12px",
    cursor: "pointer",
    fontWeight: state.isSelected ? 600 : 500,
    backgroundColor: state.isSelected
      ? "#0d6efd"
      : state.isFocused
        ? "#eff6ff"
        : "transparent",
    color: state.isSelected
      ? "#ffffff"
      : state.isFocused
        ? "#1e40af"
        : "#1e293b",
  }),
};

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();

  const [alert, setAlert] = useState<{ type: "success" | "danger"; text: string } | null>(
    null,
  );

  // Profile form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [divisionId, setDivisionId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [thanaId, setThanaId] = useState("");
  const [address, setAddress] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Cascading location options
  const [divisions, setDivisions] = useState<LocationOption[]>([]);
  const [districts, setDistricts] = useState<LocationOption[]>([]);
  const [thanas, setThanas] = useState<LocationOption[]>([]);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      setDivisionId(user.divisionId ? String(user.divisionId) : "");
      setDistrictId(user.districtId ? String(user.districtId) : "");
      setThanaId(user.thanaId ? String(user.thanaId) : "");
      setAddress(user.address || "");
      setAvatarUrl(user.avatarUrl || null);
    }
  }, [user]);

  useEffect(() => {
    getDivisions()
      .then((res) => setDivisions(Array.isArray(res) ? res : []))
      .catch(() => setDivisions([]));
  }, []);

  useEffect(() => {
    if (!divisionId) {
      setDistricts([]);
      return;
    }
    getDistricts(Number(divisionId))
      .then((res) => setDistricts(Array.isArray(res) ? res : []))
      .catch(() => setDistricts([]));
  }, [divisionId]);

  useEffect(() => {
    if (!districtId) {
      setThanas([]);
      return;
    }
    getThanas(Number(districtId))
      .then((res) => setThanas(Array.isArray(res) ? res : []))
      .catch(() => setThanas([]));
  }, [districtId]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setAlert(null);
    try {
      const res = await uploadAvatarApi(file);
      setAvatarUrl(res.avatarUrl);
      await refreshProfile();
      setAlert({ type: "success", text: "Profile photo updated successfully." });
    } catch (err: unknown) {
      setAlert({
        type: "danger",
        text: err instanceof Error ? err.message : "Failed to upload profile photo.",
      });
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setAlert(null);
    try {
      const divName = divisions.find((d) => String(d.id) === divisionId)?.name;
      const distName = districts.find((d) => String(d.id) === districtId)?.name;
      const thanaName = thanas.find((t) => String(t.id) === thanaId)?.name;
      const formattedLocation =
        [address.trim(), thanaName, distName, divName].filter(Boolean).join(", ") || null;

      await updateProfileApi({
        name: name.trim(),
        phone: phone.trim() || null,
        divisionId: divisionId ? Number(divisionId) : null,
        districtId: districtId ? Number(districtId) : null,
        thanaId: thanaId ? Number(thanaId) : null,
        address: address.trim() || null,
        location: formattedLocation,
      });
      await refreshProfile();
      setAlert({ type: "success", text: "Profile information updated successfully." });
    } catch (err: unknown) {
      setAlert({
        type: "danger",
        text: err instanceof Error ? err.message : "Failed to update profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    if (newPassword.length < 8) {
      setAlert({ type: "danger", text: "New password must be at least 8 characters long." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setAlert({ type: "danger", text: "New password and confirm password do not match." });
      return;
    }

    setSavingPassword(true);
    try {
      await changePasswordApi({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setAlert({ type: "success", text: "Password updated successfully." });
    } catch (err: unknown) {
      setAlert({
        type: "danger",
        text: err instanceof Error ? err.message : "Failed to update password.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const resolvedAvatar = resolveMediaUrl(avatarUrl);
  const initials = (user?.name || "AD")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="container-fluid py-3">
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h4 className="mb-1 fw-bold text-body">My Profile</h4>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0 small">
              <li className="breadcrumb-item">
                <Link href="/">Dashboard</Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                Profile
              </li>
            </ol>
          </nav>
        </div>
      </div>

      {alert && (
        <div
          className={`alert alert-${alert.type} alert-dismissible fade show d-flex align-items-center`}
          role="alert"
        >
          <i
            className={`bi ${alert.type === "success" ? "bi-check-circle-fill" : "bi-exclamation-triangle-fill"} me-2`}
          />
          <div className="flex-grow-1">{alert.text}</div>
          <button
            type="button"
            className="btn-close"
            onClick={() => setAlert(null)}
            aria-label="Close"
          />
        </div>
      )}

      <div className="row g-4">
        {/* Left Column: Avatar & Summary */}
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm rounded-3">
            <div className="card-body text-center p-4">
              <div className="position-relative d-inline-block mb-3">
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold shadow-sm border border-3 border-white"
                  style={{
                    width: "112px",
                    height: "112px",
                    fontSize: "2rem",
                    background: "var(--az-accent-gradient, linear-gradient(135deg, #2563eb, #4f46e5))",
                    overflow: "hidden",
                  }}
                >
                  {resolvedAvatar ? (
                    <img
                      src={resolvedAvatar}
                      alt={user?.name || "Profile Avatar"}
                      className="w-100 h-100 object-fit-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>

                <label
                  htmlFor="profile-avatar-upload"
                  className="btn btn-primary btn-sm rounded-circle position-absolute bottom-0 end-0 shadow"
                  style={{ width: "34px", height: "34px", padding: "5px" }}
                  title="Change profile photo"
                >
                  {uploadingAvatar ? (
                    <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                  ) : (
                    <i className="bi bi-camera-fill" />
                  )}
                </label>
                <input
                  id="profile-avatar-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="d-none"
                  disabled={uploadingAvatar}
                  onChange={handleAvatarChange}
                />
              </div>

              <h5 className="fw-bold mb-1 text-body">{user?.name || "Administrator"}</h5>
              <p className="text-secondary small mb-2">{user?.email}</p>
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-1">
                {user?.role?.replace("_", " ") || "ADMIN"}
              </span>

              {(user?.location || user?.phone) && (
                <div className="border-top mt-4 pt-3 text-start small text-secondary">
                  {user?.phone && (
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <i className="bi bi-telephone text-primary" />
                      <span>{user.phone}</span>
                    </div>
                  )}
                  {user?.location && (
                    <div className="d-flex align-items-start gap-2">
                      <i className="bi bi-geo-alt text-primary mt-1" />
                      <span>{user.location}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Profile Info + Password Update */}
        <div className="col-lg-8 d-flex flex-column gap-4">
          {/* Profile Information Form */}
          <div className="card border-0 shadow-sm rounded-3">
            <div className="card-header bg-transparent border-bottom py-3">
              <h6 className="mb-0 fw-bold">
                <i className="bi bi-person-lines-fill text-primary me-2" />
                Profile Information
              </h6>
            </div>
            <form onSubmit={handleSaveProfile}>
              <div className="card-body p-4">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-secondary">Full Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-secondary">Email Address</label>
                    <input
                      type="email"
                      className="form-control bg-body-tertiary"
                      value={user?.email || ""}
                      disabled
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-secondary">Phone Number</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. 017XXXXXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="col-md-6" />

                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-secondary">Division</label>
                    <Select<SelectOption>
                      instanceId="profile-division-select"
                      isSearchable
                      isClearable
                      placeholder="Search Division..."
                      options={divisions.map((div) => ({
                        value: String(div.id),
                        label: div.name,
                      }))}
                      value={
                        divisions
                          .map((div) => ({ value: String(div.id), label: div.name }))
                          .find((opt) => opt.value === divisionId) || null
                      }
                      onChange={(selected) => {
                        setDivisionId(selected ? selected.value : "");
                        setDistrictId("");
                        setThanaId("");
                      }}
                      styles={locationSelectStyles}
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-secondary">District</label>
                    <Select<SelectOption>
                      instanceId="profile-district-select"
                      isSearchable
                      isClearable
                      isDisabled={!divisionId}
                      placeholder={divisionId ? "Search District..." : "Select Division first"}
                      options={districts.map((dist) => ({
                        value: String(dist.id),
                        label: dist.name,
                      }))}
                      value={
                        districts
                          .map((dist) => ({ value: String(dist.id), label: dist.name }))
                          .find((opt) => opt.value === districtId) || null
                      }
                      onChange={(selected) => {
                        setDistrictId(selected ? selected.value : "");
                        setThanaId("");
                      }}
                      styles={locationSelectStyles}
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-secondary">Thana</label>
                    <Select<SelectOption>
                      instanceId="profile-thana-select"
                      isSearchable
                      isClearable
                      isDisabled={!districtId}
                      placeholder={districtId ? "Search Thana..." : "Select District first"}
                      options={thanas.map((t) => ({
                        value: String(t.id),
                        label: t.name,
                      }))}
                      value={
                        thanas
                          .map((t) => ({ value: String(t.id), label: t.name }))
                          .find((opt) => opt.value === thanaId) || null
                      }
                      onChange={(selected) => setThanaId(selected ? selected.value : "")}
                      styles={locationSelectStyles}
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label small fw-bold text-secondary">Address</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="House, Road, Area / Landmark"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="card-footer bg-transparent border-top px-4 py-3 text-end">
                <button
                  type="submit"
                  className="btn btn-primary px-4 fw-semibold"
                  disabled={savingProfile}
                >
                  {savingProfile ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check2-circle me-1" /> Save Profile
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Change Password Form */}
          <div className="card border-0 shadow-sm rounded-3">
            <div className="card-header bg-transparent border-bottom py-3 d-flex align-items-center justify-content-between">
              <h6 className="mb-0 fw-bold">
                <i className="bi bi-shield-lock-fill text-warning me-2" />
                Change Password
              </h6>
              <button
                type="button"
                className="btn btn-sm btn-link text-decoration-none p-0"
                onClick={() => setShowPasswords((prev) => !prev)}
              >
                <i className={`bi ${showPasswords ? "bi-eye-slash" : "bi-eye"} me-1`} />
                {showPasswords ? "Hide" : "Show"}
              </button>
            </div>
            <form onSubmit={handleChangePassword}>
              <div className="card-body p-4">
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-secondary">
                      Current Password *
                    </label>
                    <input
                      type={showPasswords ? "text" : "password"}
                      className="form-control"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-secondary">
                      New Password *
                    </label>
                    <input
                      type={showPasswords ? "text" : "password"}
                      className="form-control"
                      placeholder="Min 8 characters"
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold text-secondary">
                      Confirm Password *
                    </label>
                    <input
                      type={showPasswords ? "text" : "password"}
                      className="form-control"
                      placeholder="Repeat new password"
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="card-footer bg-transparent border-top px-4 py-3 text-end">
                <button
                  type="submit"
                  className="btn btn-dark px-4 fw-semibold"
                  disabled={savingPassword}
                >
                  {savingPassword ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-key me-1" /> Update Password
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

