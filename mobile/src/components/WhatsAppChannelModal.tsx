import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MessageCircle, ExternalLink, X } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { radii } from '../theme/spacing';

const WHATSAPP_CHANNEL_URL = 'https://whatsapp.com/channel/0029Vb9aKusFMqrY34ut7o1l';
const STORAGE_KEY = '@stutosed/wa_channel_disabled_v1';

export const WhatsAppChannelModal: React.FC = () => {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    AsyncStorage.getItem(STORAGE_KEY)
      .then((val) => {
        if (!active || val === '1') return;
        timer = setTimeout(() => {
          if (active) setVisible(true);
        }, 1800);
      })
      .catch(() => {});

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const closeForNow = () => {
    setVisible(false);
  };

  const disableForever = () => {
    AsyncStorage.setItem(STORAGE_KEY, '1').catch(() => {});
    setVisible(false);
  };

  const handleJoin = () => {
    Linking.openURL(WHATSAPP_CHANNEL_URL).catch(() => {});
    closeForNow();
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={closeForNow}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgCard, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.closeBtn,
              { backgroundColor: colors.bgCardSubtle, borderColor: colors.border },
            ]}
            onPress={closeForNow}
            activeOpacity={0.8}
          >
            <X size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.iconBox}>
            <MessageCircle size={26} color="#25D366" />
          </View>

          <Text style={[styles.title, { color: colors.text }]}>
            Join Stutosed WhatsApp Channel
          </Text>

          <Text style={[styles.body, { color: colors.textMuted }]}>
            Naye batches, daily lecture updates, PDFs aur app updates sabse pehle paane ke liye humara official WhatsApp Channel join karein.
          </Text>

          <TouchableOpacity
            style={styles.joinBtn}
            onPress={handleJoin}
            activeOpacity={0.85}
          >
            <Text style={styles.joinBtnText}>Join WhatsApp Channel</Text>
            <ExternalLink size={16} color="#09140d" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.laterBtn,
              { backgroundColor: colors.bgCardSubtle, borderColor: colors.border },
            ]}
            onPress={closeForNow}
            activeOpacity={0.8}
          >
            <Text style={[styles.laterBtnText, { color: colors.textMuted }]}>
              Maybe Later
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 2 }}
            onPress={disableForever}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: 12.5, color: colors.textDim }}>
              Don&apos;t show again
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 10, 12, 0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 22,
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(37, 211, 102, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(37, 211, 102, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  body: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 18,
  },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#25D366',
    borderRadius: radii.lg,
    paddingVertical: 12,
    marginBottom: 10,
  },
  joinBtnText: {
    color: '#09140d',
    fontSize: 14.5,
    fontWeight: '700',
  },
  laterBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
    borderWidth: 1,
    paddingVertical: 11,
  },
  laterBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
