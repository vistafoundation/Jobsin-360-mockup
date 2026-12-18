"use client";

import React from "react";
import { OUTLINE_BUTTON } from "./buttons";
import { AppleIcon, GoogleIcon, MailIcon } from "./icons";

interface SocialButtonsProps {
  onGoogle: () => void;
  onApple: () => void;
  onEmail: () => void;
}

export function SocialButtons({ onGoogle, onApple, onEmail }: SocialButtonsProps) {
  const items = [
    { label: "Google", icon: <GoogleIcon />, onClick: onGoogle },
    { label: "Apple", icon: <AppleIcon />, onClick: onApple },
    { label: "Email", icon: <MailIcon />, onClick: onEmail },
  ];

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={item.onClick}
          aria-label={`Continue with ${item.label}`}
          className={`${OUTLINE_BUTTON} flex min-h-(--auth-control) items-center justify-center gap-1.5 px-1.5 sm:gap-2 sm:px-2`}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  );
}
