import React from "react";
import { MainLayout } from "../layouts/MainLayout";

export const LegalPage: React.FC<{ kind: "privacy" | "terms" }> = ({ kind }) => {
  const isPrivacy = kind === "privacy";
  return (
    <MainLayout>
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-borderwarm bg-white p-8">
          <h1 className="font-display text-3xl font-bold text-deep">
            {isPrivacy ? "Privacy Policy" : "Terms of Use"}
          </h1>
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-muted">
            {isPrivacy ? (
              <>
                <p>
                  EcoSort processes uploaded and camera-captured waste images locally on our
                  hosted classification server. Images are never forwarded to third-party AI APIs.
                </p>
                <p>
                  For authenticated accounts, classification images and prediction metadata are
                  stored privately and accessible only to your account and authorized system
                  administrators for operational diagnostics. You may delete any individual record
                  from your History page at any time.
                </p>
              </>
            ) : (
              <>
                <p>
                  EcoSort provides automated computer-vision suggestions to assist household,
                  campus, and facility waste segregation across five streams: Plastic, Metal,
                  Paper, Glass, and Organic Waste.
                </p>
                <p>
                  Always follow municipal recycling guidelines and exercise caution when handling
                  broken glass, sharp metal edges, or contaminated containers.
                </p>
              </>
            )}
          </div>
        </div>
      </section>
    </MainLayout>
  );
};
