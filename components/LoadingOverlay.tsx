import { ActivityIndicator, Modal, Text, View } from 'react-native';

import { COLORS } from '@/constants/care';

type Props = {
  visible: boolean;
  message?: string;
};

/** Full-screen translucent overlay with a spinner and friendly message. */
export function LoadingOverlay({ visible, message = 'Loading…' }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View className="flex-1 items-center justify-center bg-black/40 px-8">
        <View className="items-center rounded-3xl bg-cream px-8 py-7 shadow-lg">
          <ActivityIndicator size="large" color={COLORS.forest} />
          <Text className="mt-4 text-center font-medium text-base text-bark">{message}</Text>
        </View>
      </View>
    </Modal>
  );
}

export default LoadingOverlay;
