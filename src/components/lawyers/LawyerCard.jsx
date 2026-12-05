import { Phone, MapPin, BadgeCheck, MessageSquare } from 'lucide-react';
import clsx from 'clsx';

const SPECIALIZATION_COLORS = {
  'Consumer Law': 'bg-blue-50 text-blue-700',
  'Criminal Law': 'bg-red-50 text-red-700',
  'Family Law': 'bg-pink-50 text-pink-700',
  'Property Law': 'bg-green-50 text-green-700',
  'Labour Law': 'bg-yellow-50 text-yellow-700',
  'Cyber Law': 'bg-purple-50 text-purple-700',
  'RTI / PIL': 'bg-orange-50 text-orange-700',
  'Constitutional Law': 'bg-navy-50 text-navy-700',
};

export default function LawyerCard({ lawyer }) {
  const { name, city, specialization, verified, languages, free_consultation, contact } = lawyer;
  const phone = contact?.replace(/[\s().-]/g, '');
  const hasPhone = phone && /^\+?[0-9]{7,15}$/.test(phone);

  return (
    <div className="card p-5 hover:border-navy-200 transition-all duration-200">
      {/* Header */}
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-navy-600 to-navy-800 flex items-center justify-center flex-shrink-0 text-white font-bold text-xl">
          {name.charAt(0)}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="font-semibold text-navy-700 text-sm md:text-base">{name}</h3>
            {verified && <BadgeCheck className="w-4 h-4 text-blue-500" aria-label="Verified" />}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
            <MapPin className="w-3.5 h-3.5 text-navy-400" /> {city}
          </p>
          {languages.length > 0 && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
              <MessageSquare className="w-3.5 h-3.5 text-navy-400" /> {languages.join(', ')}
            </p>
          )}
          {free_consultation && (
            <span className="mt-2 inline-block rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
              Free Consult
            </span>
          )}
        </div>
      </div>

      {specialization && (
        <span className={clsx(
          'inline-block mt-3 text-[10px] px-2 py-0.5 rounded-full font-medium',
          SPECIALIZATION_COLORS[specialization] || 'bg-gray-50 text-gray-600'
        )}>
          {specialization}
        </span>
      )}

      {hasPhone && (
        <a
          href={`tel:${phone}`}
          className="btn-secondary mt-4 w-full justify-center py-2 text-xs"
          aria-label={`Call ${name}`}
        >
          <Phone className="w-3.5 h-3.5" />
          Contact / संपर्क
        </a>
      )}
    </div>
  );
}
