import { View, Text, Button, Image } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { cropService } from "../../services/crop.service";
import { useRouter } from "expo-router";

export default function CropScreen() {
  const [image, setImage] = useState<any>(null);
  const router = useRouter();

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled) {
      setImage(result.assets[0]);
    }
  };

  const upload = async () => {
    try {
      if (!image) return;

      const formData = new FormData();
      formData.append("image", {
        uri: image.uri,
        name: "crop.jpg",
        type: "image/jpeg",
      } as any);

      const res = await cropService.analyzeCrop(formData);

      console.log("FULL RESPONSE:", res);

      router.push({
        pathname: "/crop/result",
        params: {
          result: JSON.stringify(res.data ?? res),
        },
      } as any);

    } catch (error: any) {
      console.log("UPLOAD ERROR:", error);
      alert(error.response?.data?.error?.message || "Upload failed");
    }
  };

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Button title="Pick Image" onPress={pickImage} />
      {image && (
        <>
          <Image
            source={{ uri: image.uri }}
            style={{ width: "100%", height: 200, marginVertical: 20 }}
          />
          <Button title="Analyze Crop" onPress={upload} />
        </>
      )}
    </View>
  );
}