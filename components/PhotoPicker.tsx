import * as ImagePicker from 'expo-image-picker';
import { Alert, Image, Pressable, Text, View } from 'react-native';

export type PickedPhoto = {
  uri: string;
  base64: string;
};

type Props = {
  /** Currently selected photo, if any, to preview. */
  value?: PickedPhoto | null;
  onPicked: (photo: PickedPhoto) => void;
  helper?: string;
};

const PICK_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.6,
  base64: true,
};

/** Reusable camera / gallery picker that returns base64 for upload + identify. */
export function PhotoPicker({ value, onPicked, helper }: Props) {
  async function takePhoto() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Camera permission needed', 'Enable camera access in Settings to take photos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync(PICK_OPTIONS);
    handleResult(result);
  }

  async function chooseFromLibrary() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Photos permission needed', 'Enable photo access in Settings to choose images.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync(PICK_OPTIONS);
    handleResult(result);
  }

  function handleResult(result: ImagePicker.ImagePickerResult) {
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset?.base64) {
      Alert.alert('Could not read photo', 'Please try a different image.');
      return;
    }
    onPicked({ uri: asset.uri, base64: asset.base64 });
  }

  return (
    <View>
      {value ? (
        <Image
          source={{ uri: value.uri }}
          className="mb-3 h-64 w-full rounded-3xl bg-cream"
          resizeMode="cover"
        />
      ) : (
        <View className="mb-3 h-64 w-full items-center justify-center rounded-3xl border-2 border-dashed border-sage bg-sage/10">
          <Text className="text-5xl">📷</Text>
          {helper ? (
            <Text className="mt-2 px-8 text-center font-sans text-sm text-bark/60">{helper}</Text>
          ) : null}
        </View>
      )}

      <View className="flex-row gap-3">
        <Pressable
          onPress={takePhoto}
          className="flex-1 items-center rounded-2xl bg-forest py-3.5 active:opacity-80">
          <Text className="font-semibold text-base text-white">📸 Take Photo</Text>
        </Pressable>
        <Pressable
          onPress={chooseFromLibrary}
          className="flex-1 items-center rounded-2xl bg-leaf py-3.5 active:opacity-80">
          <Text className="font-semibold text-base text-white">🖼 Library</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default PhotoPicker;
