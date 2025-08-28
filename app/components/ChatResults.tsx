"use client";

import Image from "next/image";
import React from "react";

type Offer = {
  title: string;
  location: string;
  validFrom: string;
  validTo: string;
  variations: string[];
  link: string;
  image: string | null;
};

interface ChatResultsProps {
  offers: Offer[];
}

const ChatResults: React.FC<ChatResultsProps> = ({ offers }) => {
  if (!offers || offers.length === 0) {
    return (
      <div className="p-4 text-gray-500 italic">
        Няма намерени оферти по зададените критерии.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      {offers.map((offer, idx) => (
        <div
          key={idx}
          className="flex flex-col md:flex-row bg-white rounded-2xl shadow-lg overflow-hidden"
        >
          {/* Снимка */}
          {offer.image && (
            <div className="md:w-1/3">
              <Image
                src={offer.image}
                alt={offer.title}
                className="h-48 w-full object-cover md:h-full"
                width={200}
                height={150}
                style={{ objectFit: 'cover' }}
                onError={(e) => {
                    e.currentTarget.src = '/placeholder.jpg'; // fallback image
                }}
              />
            </div>
          )}

          {/* Текстова част */}
          <div className="flex flex-col p-4 md:w-2/3">
            <h4 className="leading-5 font-bold text-gray-800">{offer.title}</h4>
            <p className="text-gray-600 mb-1">📍 {offer.location}</p>
            <p className="text-sm text-gray-500">
              Валидност: {offer.validFrom} → {offer.validTo}
            </p>

            <ul className="mt-3 text-gray-600 list-disc list-inside text-sm leading-5">
              {offer.variations.map((v, i) => (
                <li key={i}>{v}</li>
              ))}
            </ul>

            <div className="mt-4">
              <a
                href={offer.link}
                target="_blank"
                className="inline-block px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition"
              >
                Виж офертата
              </a>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ChatResults;
