"use client";

import Header from "@/components/Header";
import Link from "next/link";
import { ChevronDown, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { nextFromParams } from "@/lib/safeRedirect";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Suspense } from "react";

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isCompleting = searchParams.get("complete") === "true";
  const redirectPath = nextFromParams(searchParams);

  const {
    login,
    isAuthenticated,
    setLoading,
    isLoading,
    user,
    tokens,
    updateUser,
  } = useAuthStore();

  const [step, setStep] = useState(isCompleting ? 3 : 1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");

  const [formData, setFormData] = useState({
    fullName: "",
    phoneNumber: "",
    countryCode: "+91",
    location: "",
    employment: "",
    occupationOther: "",
    gender: "",
    dateOfBirth: "",
  });
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Set mounted flag and handle initial step based on URL
  useEffect(() => {
    setMounted(true);
    if (isCompleting) {
      setStep(3);
    }
  }, [isCompleting]);

  // Pre-fill name if user exists (completing registration after Google login)
  useEffect(() => {
    if (user?.name) {
      setFormData((prev) => ({ ...prev, fullName: user.name || "" }));
    }
  }, [user]);

  // Redirect if already authenticated and not completing registration and not a new user
  useEffect(() => {
    if (
      mounted &&
      isAuthenticated &&
      !isCompleting &&
      user &&
      !user.isNewUser
    ) {
      router.push(redirectPath);
    }
  }, [mounted, isAuthenticated, isCompleting, router, user, redirectPath]);

  // Redirect to login if trying to complete but not authenticated
  useEffect(() => {
    if (mounted && step === 3 && !isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent(redirectPath)}`);
    }
  }, [mounted, step, isAuthenticated, router, redirectPath]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleInitialSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter email and password");
      return;
    }
    if (formData.phoneNumber.length !== 10) {
      setError("Enter a valid 10-digit mobile number");
      return;
    }

    try {
      setLoading(true);
      setError("");
      await authApi.signup({
        email,
        password,
        phoneNumber: formData.phoneNumber,
        countryCode: "+91",
      });
      setStep(2); // Move to OTP step
      setError(""); // Clear any previous errors
      startResendCooldown();
    } catch (err: any) {
      console.error("Signup error:", err);
      setError(err.response?.data?.message || "Failed to initiate signup.");
    } finally {
      setLoading(false);
    }
  };

  const startResendCooldown = () => {
    setResendCooldown(30);
    const interval = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    try {
      setLoading(true);
      setError("");
      await authApi.resendOtp(email);
      startResendCooldown();
    } catch (err: any) {
      console.error("Resend OTP error:", err);
      setError(err.response?.data?.message || "Failed to resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) {
      setError("Please enter OTP");
      return;
    }

    try {
      setLoading(true);
      setError("");
      await authApi.verifyOtp({ email, otp });

      // Auto login after verification to get tokens
      const loginResponse = await authApi.login({ email, password });

      login(
        {
          id: loginResponse.user.id,
          email: loginResponse.user.email,
          name: loginResponse.user.name,
          profilePicture: loginResponse.user.profilePicture,
          isNewUser: loginResponse.user.isNewUser,
        },
        {
          accessToken: loginResponse.tokens.accessToken,
          refreshToken: loginResponse.tokens.refreshToken,
          expiresIn: loginResponse.tokens.expiresIn,
        },
      );

      // Move to completion step
      router.push(
        `/signup?complete=true&redirect=${encodeURIComponent(redirectPath)}`,
      );
    } catch (err: any) {
      console.error("OTP Verification error:", err);
      setError(err.response?.data?.message || "Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.fullName ||
      !formData.phoneNumber ||
      !formData.location ||
      !formData.employment ||
      !formData.gender ||
      !formData.dateOfBirth
    ) {
      setError("Please fill in all required fields");
      return;
    }

    if (formData.employment === "Other" && !formData.occupationOther) {
      setError("Please specify your occupation");
      return;
    }

    try {
      setLoading(true);
      setError("");

      if (tokens?.accessToken) {
        const userData = {
          fullName: formData.fullName,
          phoneNumber: formData.phoneNumber,
          countryCode: formData.countryCode,
          location: formData.location,
          employment: formData.employment,
          occupationOther:
            formData.employment === "Other"
              ? formData.occupationOther
              : undefined,
          gender: formData.gender,
          dateOfBirth: formData.dateOfBirth,
        };

        await authApi.register(userData);
        updateUser(userData);

        router.push(redirectPath);
      } else {
        setError("Session expired. Please login again.");
        setTimeout(
          () =>
            router.push(
              `/login?redirect=${encodeURIComponent(redirectPath)}`,
            ),
          2000,
        );
      }
    } catch (err) {
      console.error("Registration error:", err);
      setError("Failed to complete registration. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 font-sans text-gray-900 flex flex-col relative overflow-hidden">
      <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-[#2D55FB]/30 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-[#2D55FB]/30 rounded-full blur-[100px] pointer-events-none" />

      <Header />

      <div className="flex-grow flex items-center justify-center p-4 py-12 relative z-10">
        <div className="bg-white rounded-[32px] shadow-xl w-full max-w-5xl p-8 md:p-16 border border-white">
          <h1 className="text-2xl md:text-3xl font-bold mb-12 text-center">
            <span className="text-[#F7AE49]">
              {step === 3
                ? "Complete Your Profile"
                : step === 2
                  ? "Verify Email"
                  : "Getting Started"}
            </span>{" "}
            <span className="text-[#1d2567]">
              {step === 3
                ? "- Almost Done!"
                : step === 2
                  ? "- Enter OTP"
                  : "- Create an Account"}
            </span>
          </h1>

          {/* Show user info if completing */}
          {step === 3 && user && (
            <div className="mb-8 flex items-center justify-center gap-4 p-4 bg-blue-50 rounded-xl">
              {user.profilePicture && (
                <img
                  src={user.profilePicture}
                  alt={user.name || "Profile"}
                  className="w-12 h-12 rounded-full"
                />
              )}
              <div>
                <p className="font-medium text-gray-800">{user.name}</p>
                <p className="text-sm text-gray-500">{user.email}</p>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm text-center">
              {error}
            </div>
          )}

          <div className="w-full max-w-lg mx-auto">
            {step === 1 && (
              <form onSubmit={handleInitialSignup}>
                <div className="mb-6">
                  <label className="block text-gray-500 text-sm mb-2 font-medium">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-4 py-3 outline-none focus:border-[#2D336B] transition-colors text-gray-700 placeholder:text-gray-400 bg-white"
                  />
                </div>
                {/* Collected here rather than at the profile step, so the
                    verification OTP can go by SMS as well as email. */}
                <div className="mb-6">
                  <label className="block text-gray-500 text-sm mb-2 font-medium">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-4 rounded-l-lg border border-r-0 border-gray-200 bg-gray-50 text-gray-500">
                      +91
                    </span>
                    <input
                      type="tel"
                      required
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10 digit mobile number"
                      value={formData.phoneNumber}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                        setFormData((prev) => ({ ...prev, phoneNumber: digits }));
                      }}
                      className="w-full border border-gray-200 rounded-r-lg px-4 py-3 outline-none focus:border-[#2D336B] transition-colors text-gray-700 placeholder:text-gray-400 bg-white"
                    />
                  </div>
                </div>

                <div className="mb-8">
                  <label className="block text-gray-500 text-sm mb-2 font-medium">
                    Password <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-4 py-3 outline-none focus:border-[#2D336B] transition-colors text-gray-700 placeholder:text-gray-400 bg-white"
                  />
                </div>

                <div className="space-y-4">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-[#1d2567] hover:bg-[#151b4d] disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg shadow-md transition-colors flex items-center justify-center gap-2"
                  >
                    {isLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      "Continue"
                    )}
                  </button>

                  <div className="text-center mt-4">
                    <span className="text-gray-400 text-sm">
                      Already Have An Account ?{" "}
                    </span>
                    <Link
                      href={`/login?redirect=${encodeURIComponent(redirectPath)}`}
                      className="text-[#1d2567] font-semibold text-sm hover:underline"
                    >
                      Log In
                    </Link>
                  </div>
                </div>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleVerifyOtp}>
                <div className="mb-6">
                  <p className="text-sm text-gray-500 mb-6 text-center">
                    We&apos;ve sent a verification code to{" "}
                    <strong>{email}</strong>
                  </p>
                  <label className="block text-gray-500 text-sm mb-2 font-medium">
                    Enter OTP <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-4 py-3 outline-none focus:border-[#2D336B] transition-colors text-gray-700 placeholder:text-gray-400 bg-white"
                  />
                  <div className="text-right mt-2">
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={resendCooldown > 0 || isLoading}
                      className="text-sm text-blue-500 hover:text-blue-700 font-medium disabled:text-gray-400"
                    >
                      {resendCooldown > 0
                        ? `Resend OTP in ${resendCooldown}s`
                        : "Resend OTP"}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-[#1d2567] hover:bg-[#151b4d] disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg shadow-md transition-colors flex items-center justify-center gap-2 mb-4"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    "Verify & Continue"
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="w-full text-gray-500 hover:text-gray-700 text-sm font-medium"
                >
                  Back to Email
                </button>
              </form>
            )}

            {step === 3 && (
              <form onSubmit={handleCompleteProfile} className="w-full">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                  {/* Full Name */}
                  <div className="space-y-2">
                    <label className="block text-gray-700 font-semibold text-sm">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="Enter your full name"
                      className="w-full border border-gray-200 rounded-lg px-4 py-3.5 outline-none focus:border-[#2D336B] focus:ring-1 focus:ring-[#2D336B] transition-all text-gray-700 placeholder:text-gray-400 bg-white"
                    />
                  </div>

                  {/* Location */}
                  <div className="space-y-2">
                    <label className="block text-gray-700 font-semibold text-sm">
                      Location <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        name="location"
                        value={formData.location}
                        onChange={handleChange}
                        className="w-full border border-gray-200 rounded-lg px-4 py-3.5 outline-none focus:border-[#2D336B] focus:ring-1 focus:ring-[#2D336B] transition-all text-gray-700 appearance-none bg-white cursor-pointer"
                      >
                        <option value="" disabled>
                          Select your city
                        </option>
                        <option value="Hyderabad">Hyderabad</option>
                        <option value="Bangalore">Bangalore</option>
                        <option value="Mumbai">Mumbai</option>
                        <option value="Delhi">Delhi</option>
                        <option value="Chennai">Chennai</option>
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                    </div>
                  </div>

                  {/* Phone Number */}
                  <div className="space-y-2">
                    <label className="block text-gray-700 font-semibold text-sm">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-3">
                      <div className="relative w-20 shrink-0">
                        <select
                          name="countryCode"
                          value={formData.countryCode}
                          onChange={handleChange}
                          className="w-full border border-gray-200 rounded-lg px-3 py-3.5 outline-none focus:border-[#2D336B] focus:ring-1 focus:ring-[#2D336B] transition-all text-gray-700 appearance-none bg-white cursor-pointer font-medium"
                        >
                          <option value="+91">+91</option>
                          <option value="+1">+1</option>
                          <option value="+44">+44</option>
                          <option value="+234">+234</option>
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                      </div>
                      <input
                        type="text"
                        name="phoneNumber"
                        value={formData.phoneNumber}
                        onChange={handleChange}
                        placeholder="Mobile number"
                        className="w-full border border-gray-200 rounded-lg px-4 py-3.5 outline-none focus:border-[#2D336B] focus:ring-1 focus:ring-[#2D336B] transition-all text-gray-700 placeholder:text-gray-400 bg-white"
                      />
                    </div>
                  </div>

                  {/* Employment */}
                  <div className="space-y-2">
                    <label className="block text-gray-700 font-semibold text-sm">
                      Employment <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        name="employment"
                        value={formData.employment}
                        onChange={handleChange}
                        className="w-full border border-gray-200 rounded-lg px-4 py-3.5 outline-none focus:border-[#2D336B] focus:ring-1 focus:ring-[#2D336B] transition-all text-gray-700 appearance-none bg-white cursor-pointer"
                      >
                        <option value="" disabled>
                          Select your employment
                        </option>
                        <option value="Salaried">Salaried</option>
                        <option value="Self Employed">Self Employed</option>
                        <option value="Business">Business</option>
                        <option value="Student">Student</option>
                        <option value="Retired">Retired</option>
                        <option value="Other">Other</option>
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div className="space-y-2">
                    <label className="block text-gray-700 font-semibold text-sm">
                      Date of Birth <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="dateOfBirth"
                      value={formData.dateOfBirth}
                      onChange={handleChange}
                      className="w-full border border-gray-200 rounded-lg px-4 py-3.5 outline-none focus:border-[#2D336B] focus:ring-1 focus:ring-[#2D336B] transition-all text-gray-700 placeholder:text-gray-400 bg-white"
                    />
                  </div>

                  {/* Gender */}
                  <div className="space-y-2">
                    <label className="block text-gray-700 font-semibold text-sm">
                      Gender <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        className="w-full border border-gray-200 rounded-lg px-4 py-3.5 outline-none focus:border-[#2D336B] focus:ring-1 focus:ring-[#2D336B] transition-all text-gray-700 appearance-none bg-white cursor-pointer"
                      >
                        <option value="" disabled>
                          Select Gender
                        </option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                    </div>
                  </div>

                  {/* Occupation Other - Full Width */}
                  {formData.employment === "Other" && (
                    <div className="md:col-span-2 space-y-2">
                      <label className="block text-gray-700 font-semibold text-sm">
                        Occupation Description{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="occupationOther"
                        value={formData.occupationOther}
                        onChange={handleChange}
                        placeholder="Please describe your occupation"
                        className="w-full border border-gray-200 rounded-lg px-4 py-3.5 outline-none focus:border-[#2D336B] focus:ring-1 focus:ring-[#2D336B] transition-all text-gray-700 placeholder:text-gray-400 bg-white"
                      />
                    </div>
                  )}

                  {/* Submit Button */}
                  <div className="md:col-span-2 pt-6">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full bg-[#1d2567] hover:bg-[#151b4d] disabled:bg-gray-400 text-white font-bold py-4 rounded-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-3 text-lg"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-6 h-6 animate-spin" />
                          Completing Profile...
                        </>
                      ) : (
                        "Complete Registration"
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#2D55FB]" />
        </div>
      }
    >
      <SignUpForm />
    </Suspense>
  );
}
