import api from "@/lib/api";
import type { LegalVerificationResponse, LoanApplicationResponse } from "@/lib/api";

/* The v2 forms collect the same fields as the app (legalverification.dart,
   loaneligibilityscreen.dart) and post them to the same endpoints with the same
   authenticated client as legalVerificationApi.apply / loanApi.apply. */

export interface LegalVerificationFull {
  ownerName: string;
  ownerMobile: string;
  ownerEmail: string;
  ownerAddress: string;
  propertyType: string;
  propertyLocation: string;
  surveyNumber: string;
  propertyArea: string;
  layoutName: string;
  ownerType: string;
  numberOfOwners: string;
  yearOfPurchase: string;
  isPropertyUnderLoan: boolean;
  loanAmount: string;
  monthlyEmi: string;
  titleDeed: File | null;
  encumbranceCertificate: File | null;
  taxReceipt: File | null;
  linkDocuments: File | null;
  layoutApproval: File | null;
  idProof: File | null;
}

export async function submitLegalVerification(d: LegalVerificationFull): Promise<LegalVerificationResponse> {
  const fd = new FormData();
  const text: [string, string][] = [
    ["ownerName", d.ownerName],
    ["ownerMobile", d.ownerMobile],
    ["ownerEmail", d.ownerEmail],
    ["ownerAddress", d.ownerAddress],
    ["propertyType", d.propertyType],
    ["propertyLocation", d.propertyLocation],
    ["surveyNumber", d.surveyNumber],
    ["propertyArea", d.propertyArea],
    ["layoutName", d.layoutName],
    ["ownerType", d.ownerType],
    ["numberOfOwners", d.numberOfOwners],
    ["yearOfPurchase", d.yearOfPurchase],
  ];
  text.forEach(([k, v]) => fd.append(k, v.trim()));
  fd.append("isPropertyUnderLoan", String(d.isPropertyUnderLoan));
  if (d.isPropertyUnderLoan && (d.loanAmount.trim() || d.monthlyEmi.trim())) {
    fd.append("remarks", `Loan Amount: ${d.loanAmount.trim()}, Monthly EMI: ${d.monthlyEmi.trim()}`);
  }
  const files: [string, File | null][] = [
    ["titleDeed", d.titleDeed],
    ["encumbranceCertificate", d.encumbranceCertificate],
    ["taxReceipt", d.taxReceipt],
    ["linkDocuments", d.linkDocuments],
    ["layoutApproval", d.layoutApproval],
    ["idProof", d.idProof],
  ];
  files.forEach(([k, f]) => {
    if (f) fd.append(k, f);
  });
  const res = await api.post("/legal-verification/apply", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

export interface LoanApplicationFull {
  fullName: string;
  mobileNumber: string;
  age: string;
  email: string;
  city: string;
  employmentType: string;
  companyName: string;
  totalWorkExperience: string;
  monthlyIncome: string;
  propertyType: string;
  propertyLocation: string;
  propertyValue: string;
  loanAmountRequired: string;
  downPayment: string;
  hasExistingLoans: boolean;
  monthlyEMI: string;
  panFile: File;
  aadhaarFile: File;
  incomeProofFile: File;
}

const digits = (s: string) => s.replace(/\D/g, "");

export async function submitLoanApplication(d: LoanApplicationFull): Promise<LoanApplicationResponse> {
  const fd = new FormData();
  fd.append("fullName", d.fullName.trim());
  fd.append("mobileNumber", digits(d.mobileNumber));
  fd.append("age", d.age.trim());
  fd.append("email", d.email.trim());
  fd.append("city", d.city.trim());
  fd.append("employmentType", d.employmentType);
  fd.append("companyName", d.companyName.trim());
  fd.append("totalWorkExperience", d.totalWorkExperience.trim());
  fd.append("monthlyIncome", digits(d.monthlyIncome));
  fd.append("propertyType", d.propertyType);
  fd.append("propertyLocation", d.propertyLocation.trim());
  fd.append("propertyValue", digits(d.propertyValue));
  fd.append("loanAmountRequired", digits(d.loanAmountRequired));
  /* desiredAmount keeps the web's My Applications list showing an amount */
  if (digits(d.loanAmountRequired)) fd.append("desiredAmount", digits(d.loanAmountRequired));
  fd.append("downPayment", digits(d.downPayment));
  fd.append("hasExistingLoans", String(d.hasExistingLoans));
  fd.append("monthlyEMI", d.hasExistingLoans ? digits(d.monthlyEMI) : "0");
  fd.append("documents", d.panFile, `PAN_${d.panFile.name}`);
  fd.append("documents", d.aadhaarFile, `AADHAAR_${d.aadhaarFile.name}`);
  fd.append("documents", d.incomeProofFile, `INCOME_${d.incomeProofFile.name}`);
  const res = await api.post("/loan/apply", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}
