import React, { useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  Image,
  StyleSheet,
  Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { fixImageUrl } from '../utils/imageUrl';

const DoctorCard = React.memo(
  ({
    doctor,
    isConnected = false,
    isPending = false,
    onPress,
    onConnect,
    onCancelPending,
    onChat,
    onBookAppointment,
    isRTL = false,
    t,
  }) => {
    const doctorData = useMemo(() => {
      let doctorProfile = doctor?.doctorProfile || doctor || {};
      let doctorUser = doctor?.user || doctorProfile?.user || {};

      if (!doctorUser?.first_name && !doctorUser?.last_name) {
        if (doctor?.first_name || doctor?.last_name) {
          doctorUser = {
            first_name: doctor.first_name,
            last_name: doctor.last_name,
            profile_picture: doctor.profile_picture || doctorUser?.profile_picture,
            ...doctorUser,
          };
          doctorProfile = doctor;
        }
      }

      const specSource =
        doctor?.specialization || doctorProfile?.specialization || [];
      const specializations = Array.isArray(specSource)
        ? specSource
        : typeof specSource === 'string'
          ? (() => {
              try {
                return JSON.parse(specSource || '[]');
              } catch {
                return specSource ? [specSource] : [];
              }
            })()
          : [];

      return {
        doctorProfile,
        doctorUser,
        specializations,
        clinicName: doctor?.clinic_name || doctorProfile?.clinic_name || '',
        clinicAddress:
          doctor?.clinic_address || doctorProfile?.clinic_address || '',
        city: doctor?.city || doctorProfile?.city || '',
        area: doctor?.area || doctorProfile?.area || '',
        yearsOfExperience:
          doctor?.years_of_experience || doctorProfile?.years_of_experience || null,
        consultationFee:
          doctor?.consultation_fee ||
          doctorProfile?.consultation_fee ||
          doctor?.consultationFee ||
          doctorProfile?.consultationFee ||
          null,
        worksOnline: doctor?.works_online ?? doctorProfile?.works_online ?? false,
        verificationStatus:
          doctor?.verification_status || doctorProfile?.verification_status || '',
        rating: doctor?.rating || doctorProfile?.rating || null,
        totalReviews: doctor?.total_reviews || doctorProfile?.total_reviews || 0,
      };
    }, [doctor]);

    const {
      doctorUser,
      specializations,
      clinicName,
      clinicAddress,
      city,
      area,
      yearsOfExperience,
      consultationFee,
      worksOnline,
      verificationStatus,
      rating,
      totalReviews,
    } = doctorData;

    const fullName = useMemo(() => {
      const firstName = doctorUser?.first_name || doctor?.first_name || '';
      const lastName = doctorUser?.last_name || doctor?.last_name || '';
      const name = `${firstName} ${lastName}`.trim();
      return name || 'Doctor';
    }, [doctorUser?.first_name, doctorUser?.last_name, doctor?.first_name, doctor?.last_name]);

    const locationText = useMemo(() => {
      if (clinicAddress) return clinicAddress;
      if (city && area) return `${city}، ${area}`;
      if (city) return city;
      if (area) return area;
      return null;
    }, [clinicAddress, city, area]);

    const feeText = useMemo(() => {
      if (consultationFee === null || consultationFee === undefined || consultationFee === '' || consultationFee === 0) return null;
      const fee = parseFloat(consultationFee);
      if (isNaN(fee) || fee <= 0) return null;
      const currency = t?.('connectDoctor.currency') || 'ILS';
      return `${fee.toFixed(0)} ${currency}`;
    }, [consultationFee, t]);

    const hasSecondary =
      isConnected && (Boolean(onChat) || (Boolean(onBookAppointment) && !worksOnline));

    return (
      <Pressable
        onPress={onPress}
        android_ripple={{ color: 'rgba(99,102,241,0.10)' }}
        style={({ pressed }) => [
          styles.card,
          pressed && styles.cardPressed,
        ]}
      >
        {/* Top status strip (subtle, premium) */}
        {(isConnected || isPending) && (
          <LinearGradient
            colors={isConnected ? ['#10b981', '#34d399'] : ['#f59e0b', '#fbbf24']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.statusStrip}
          />
        )}

        <View style={[styles.row, isRTL && styles.rowRTL]}>
          {/* Avatar */}
          <View style={[styles.avatarWrap, isRTL && styles.avatarWrapRTL]}>
            <View style={styles.avatarRing}>
              {doctorUser?.profile_picture ? (
                <Image
                  source={{
                    uri:
                      fixImageUrl(doctorUser.profile_picture) ||
                      doctorUser.profile_picture,
                  }}
                  style={styles.avatar}
                  resizeMode="cover"
                />
              ) : (
                <LinearGradient
                  colors={['#6366f1', '#8b5cf6']}
                  style={styles.avatarFallback}
                >
                  <MaterialIcons name="person" size={22} color="#fff" />
                </LinearGradient>
              )}
            </View>

            {/* Online Indicator */}
            {worksOnline && (
              <View style={styles.onlineIndicator}>
                <LinearGradient
                  colors={['#10b981', '#059669']}
                  style={styles.onlineBadge}
                >
                  <View style={styles.onlineDot} />
                  <Text style={styles.onlineText}>{t?.('doctor.online') || 'Online'}</Text>
                </LinearGradient>
              </View>
            )}
          </View>

          {/* Content */}
          <View style={[styles.content, isRTL && styles.contentRTL]}>
            {/* Title row */}
            <View style={[styles.topRow, isRTL && styles.topRowRTL]}>
              <View style={[styles.nameRow, isRTL && styles.nameRowRTL]}>
                <Text style={[styles.name, isRTL && styles.textRTL]} numberOfLines={1}>
                  {fullName}
                </Text>

                {verificationStatus === 'verified' && (
                  <View style={styles.verifiedBadge}>
                    <MaterialIcons name="verified" size={14} color="#10b981" />
                    <Text style={styles.verifiedText}>
                      {t?.('doctor.verified') || 'Verified'}
                    </Text>
                  </View>
                )}
              </View>

              <View style={[styles.metaRow, isRTL && styles.metaRowRTL]}>
                {isPending && (
                  <View style={styles.pendingBadge}>
                    <MaterialIcons name="schedule" size={14} color="#b45309" />
                    <Text style={styles.pendingText}>
                      {t?.('connectDoctor.pending') || 'Pending'}
                    </Text>
                  </View>
                )}

                {rating && rating > 0 ? (
                  <View style={styles.ratingPill}>
                    <MaterialIcons name="star" size={14} color="#f59e0b" />
                    <Text style={styles.ratingText}>{parseFloat(rating).toFixed(1)}</Text>
                    {totalReviews > 0 && (
                      <Text style={styles.reviewsText}>({totalReviews})</Text>
                    )}
                  </View>
                ) : null}
              </View>
            </View>

            {/* Specs chips */}
            {specializations?.length > 0 && (
              <View style={[styles.chips, isRTL && styles.chipsRTL]}>
                {specializations.slice(0, 3).map((spec, idx) => (
                  <View key={`${spec}-${idx}`} style={styles.chip}>
                    <Text style={styles.chipText} numberOfLines={1}>
                      {spec}
                    </Text>
                  </View>
                ))}
                {specializations.length > 3 && (
                  <View style={[styles.chip, styles.chipMore]}>
                    <Text style={styles.chipMoreText}>+{specializations.length - 3}</Text>
                  </View>
                )}
              </View>
            )}

            {/* Details */}
            <View style={styles.details}>
              {clinicName ? (
                <InfoRow
                  isRTL={isRTL}
                  icon="business"
                  tint="#2563eb"
                  bg="rgba(37,99,235,0.10)"
                  text={clinicName}
                />
              ) : null}

              {locationText ? (
                <InfoRow
                  isRTL={isRTL}
                  icon="location-on"
                  tint="#16a34a"
                  bg="rgba(22,163,74,0.10)"
                  text={locationText}
                />
              ) : null}

              <View style={[styles.inline2, isRTL && styles.inline2RTL]}>
                {yearsOfExperience && yearsOfExperience > 0 ? (
                  <InfoRowCompact
                    isRTL={isRTL}
                    icon="work"
                    tint="#b45309"
                    bg="rgba(245,158,11,0.12)"
                    text={`${yearsOfExperience} ${t?.('connectDoctor.yearsExperience') || 'yrs'}`}
                  />
                ) : null}

                {feeText ? (
                  <InfoRowCompact
                    isRTL={isRTL}
                    icon="payments"
                    tint="#7c3aed"
                    bg="rgba(124,58,237,0.12)"
                    text={feeText}
                  />
                ) : null}
              </View>
            </View>

            {/* Actions */}
            <View style={[styles.actions, isRTL && styles.actionsRTL]}>
              {isConnected ? (
                <>
                  {onChat && (
                    <Pressable
                      onPress={onChat}
                      android_ripple={{ color: 'rgba(255,255,255,0.16)' }}
                      style={({ pressed }) => [
                        styles.btn,
                        styles.btnPrimary,
                        pressed && styles.btnPressed,
                      ]}
                    >
                      <LinearGradient
                        colors={['#6366f1', '#4f46e5']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.btnInner}
                      >
                        <MaterialIcons name="chat-bubble" size={16} color="#fff" />
                        <Text style={styles.btnText}>
                          {t?.('doctor.chat') || 'Chat'}
                        </Text>
                      </LinearGradient>
                    </Pressable>
                  )}

                  {onBookAppointment && !worksOnline && (
                    <Pressable
                      onPress={onBookAppointment}
                      android_ripple={{ color: 'rgba(16,185,129,0.14)' }}
                      style={({ pressed }) => [
                        styles.btn,
                        styles.btnGhost,
                        pressed && styles.btnPressed,
                      ]}
                    >
                      <View style={styles.btnInnerGhost}>
                        <MaterialIcons name="event" size={16} color="#10b981" />
                        <Text style={styles.btnTextGhost}>
                          {t?.('doctor.bookAppointment') || 'Book'}
                        </Text>
                      </View>
                    </Pressable>
                  )}

                  {/* If connected but no actions available, show subtle state */}
                  {!hasSecondary && (
                    <View style={styles.connectedPill}>
                      <MaterialIcons name="check-circle" size={16} color="#10b981" />
                      <Text style={styles.connectedText}>
                        {t?.('doctor.connected') || 'Connected'}
                      </Text>
                    </View>
                  )}
                </>
              ) : isPending ? (
                <View style={styles.pendingContainer}>
                  {/* Premium Waiting Card */}
                  <LinearGradient
                    colors={['#fef3c7', '#fde68a', '#fcd34d']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.pendingCard}
                  >
                    <View style={styles.pendingIconWrap}>
                      <View style={styles.pendingIconBg}>
                        <MaterialIcons name="hourglass-top" size={20} color="#d97706" />
                      </View>
                    </View>
                    <View style={styles.pendingContent}>
                      <Text style={styles.pendingTitle}>
                        {t?.('connectDoctor.requestSent') || 'Request Sent'}
                      </Text>
                      <Text style={styles.pendingSubtitle}>
                        {t?.('connectDoctor.waitingForDoctorResponse') || "Waiting for doctor's response"}
                      </Text>
                    </View>
                    <View style={styles.pendingStatusDot} />
                  </LinearGradient>

                  {onCancelPending ? (
                    <Pressable
                      onPress={onCancelPending}
                      android_ripple={{ color: 'rgba(239,68,68,0.08)' }}
                      style={({ pressed }) => [
                        styles.cancelRequestBtn,
                        pressed && styles.btnPressed,
                      ]}
                    >
                      <MaterialIcons name="close" size={14} color="#94a3b8" />
                      <Text style={styles.cancelRequestText}>
                        {t?.('connectDoctor.cancelRequest') || 'Cancel'}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : (
                <Pressable
                  onPress={onConnect}
                  android_ripple={{ color: 'rgba(255,255,255,0.16)' }}
                  style={({ pressed }) => [
                    styles.btn,
                    styles.btnPrimary,
                    pressed && styles.btnPressed,
                  ]}
                >
                  <LinearGradient
                    colors={['#6366f1', '#4f46e5']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.btnInner}
                  >
                    <MaterialIcons name="person-add" size={16} color="#fff" />
                    <Text style={styles.btnText}>
                      {t?.('connectDoctor.quickConnect') || 'Connect'}
                    </Text>
                  </LinearGradient>
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Pressable>
    );
  },
  (prevProps, nextProps) =>
    prevProps.doctor?.id === nextProps.doctor?.id &&
    prevProps.isConnected === nextProps.isConnected &&
    prevProps.isPending === nextProps.isPending &&
    prevProps.isRTL === nextProps.isRTL
);

DoctorCard.displayName = 'DoctorCard';

function InfoRow({ icon, tint, bg, text, isRTL }) {
  return (
    <View style={[styles.infoRow, isRTL && styles.infoRowRTL]}>
      <View style={[styles.infoIcon, { backgroundColor: bg }]}>
        <MaterialIcons name={icon} size={14} color={tint} />
      </View>
      <Text style={[styles.infoText, isRTL && styles.textRTL]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

function InfoRowCompact({ icon, tint, bg, text, isRTL }) {
  return (
    <View style={[styles.compactPill, isRTL && styles.compactPillRTL]}>
      <View style={[styles.compactIcon, { backgroundColor: bg }]}>
        <MaterialIcons name={icon} size={14} color={tint} />
      </View>
      <Text style={[styles.compactText, isRTL && styles.textRTL]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    marginHorizontal: 16,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.08)',
    ...Platform.select({
      ios: {
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: { elevation: 3 },
    }),
  },
  cardPressed: { opacity: 0.96, transform: [{ scale: 0.995 }] },

  statusStrip: { height: 3, width: '100%' },

  row: { flexDirection: 'row', padding: 14, gap: 12 },
  rowRTL: { flexDirection: 'row-reverse' },

  avatarWrap: { alignItems: 'center' },
  avatarWrapRTL: { alignItems: 'center' },

  avatarRing: {
    padding: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(99,102,241,0.12)',
  },
  avatar: { width: 58, height: 58, borderRadius: 29 },
  avatarFallback: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },

  onlineIndicator: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  onlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ffffff',
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 2,
    elevation: 2,
  },
  onlineText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.3,
  },

  content: { flex: 1 },
  contentRTL: { alignItems: 'flex-end' },

  topRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  topRowRTL: { flexDirection: 'row-reverse' },

  nameRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  nameRowRTL: { flexDirection: 'row-reverse' },

  name: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: 0.2,
    maxWidth: '72%',
  },

  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(16,185,129,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.22)',
  },
  verifiedText: { fontSize: 11, fontWeight: '800', color: '#065f46' },

  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaRowRTL: { flexDirection: 'row-reverse' },

  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(245,158,11,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.30)',
  },
  pendingText: { fontSize: 12, fontWeight: '800', color: '#92400e' },

  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(245,158,11,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.25)',
  },
  ratingText: { fontSize: 12, fontWeight: '900', color: '#92400e' },
  reviewsText: { fontSize: 12, fontWeight: '700', color: '#a16207' },

  chips: { marginTop: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipsRTL: { flexDirection: 'row-reverse' },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(99,102,241,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.22)',
  },
  chipText: { fontSize: 12, fontWeight: '800', color: '#4338ca' },
  chipMore: {
    backgroundColor: 'rgba(15,23,42,0.06)',
    borderColor: 'rgba(15,23,42,0.10)',
  },
  chipMoreText: { fontSize: 12, fontWeight: '900', color: '#475569' },

  details: { marginTop: 10, gap: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoRowRTL: { flexDirection: 'row-reverse' },
  infoIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: { flex: 1, fontSize: 13, fontWeight: '700', color: '#334155' },

  inline2: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  inline2RTL: { flexDirection: 'row-reverse' },
  compactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: 'rgba(15,23,42,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.06)',
  },
  compactPillRTL: { flexDirection: 'row-reverse' },
  compactIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactText: { fontSize: 12, fontWeight: '800', color: '#0f172a' },

  actions: { marginTop: 12, flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  actionsRTL: { flexDirection: 'row-reverse' },

  btn: {
    borderRadius: 14,
    overflow: 'hidden',
    flexGrow: 1,
    flexBasis: '48%',
    minWidth: 0,
  },
  btnPressed: { transform: [{ scale: 0.99 }] },

  btnPrimary: {
    borderWidth: 0,
  },
  btnInner: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: { fontSize: 13, fontWeight: '900', color: '#fff', letterSpacing: 0.2 },

  btnGhost: {
    backgroundColor: 'rgba(16,185,129,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.35)',
  },
  btnInnerGhost: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnTextGhost: { fontSize: 13, fontWeight: '900', color: '#047857' },

  btnDangerGhost: {
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  btnInnerDangerGhost: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnTextDangerGhost: { fontSize: 13, fontWeight: '900', color: '#ef4444' },

  // Premium Pending/Waiting UI
  pendingContainer: {
    width: '100%',
    gap: 8,
  },
  pendingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#f59e0b',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.20,
        shadowRadius: 8,
      },
      android: { elevation: 4 },
    }),
  },
  pendingIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(217,119,6,0.25)',
  },
  pendingContent: {
    flex: 1,
  },
  pendingTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#92400e',
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  pendingSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#a16207',
    opacity: 0.85,
  },
  pendingStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#f59e0b',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  cancelRequestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignSelf: 'center',
  },
  cancelRequestText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
  },

  connectedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(16,185,129,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.25)',
  },
  connectedText: { fontSize: 13, fontWeight: '900', color: '#065f46' },

  textRTL: { textAlign: 'right' },
});

export default DoctorCard;
