import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator, ScrollView } from "react-native";
import { useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { cropService } from "../../services/crop.service";

export default function ScanScreen() {
    const [image, setImage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<any>(null);

    const pickImage = async (useCamera: boolean = false) => {
        let result;
        if (useCamera) {
            const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
            if (permissionResult.granted === false) {
                alert("You've refused to allow this app to access your camera!");
                return;
            }
            result = await ImagePicker.launchCameraAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [4, 3],
                quality: 1,
            });
        } else {
            result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [4, 3],
                quality: 1,
            });
        }

        if (!result.canceled) {
            setImage(result.assets[0].uri);
            setResult(null); // Clear previous results
        }
    };

    const analyzeImage = async () => {
        if (!image) return;
        try {
            setLoading(true);

            const formData = new FormData() as any;
            const filename = image.split('/').pop() || 'upload.jpg';
            const match = /\.(\w+)$/.exec(filename);
            const type = match ? `image/${match[1]}` : `image`;

            formData.append('image', {
                uri: image,
                name: filename,
                type,
            });

            // Mock GPS coordinates for now
            formData.append('location[latitude]', '12.9716');
            formData.append('location[longitude]', '77.5946');
            formData.append('location[accuracy]', '10');

            const res = await cropService.analyzeCrop(formData);
            setResult(res.data);
        } catch (error: any) {
            alert(error.response?.data?.message || "Failed to analyze image");
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.content}>
                <Text style={styles.title}>Scan Your Crop</Text>
                <Text style={styles.subtitle}>Take a photo of the affected plant area</Text>

                <View style={styles.imageContainer}>
                    {image ? (
                        <Image source={{ uri: image }} style={styles.image} />
                    ) : (
                        <View style={styles.placeholder}>
                            <Ionicons name="image-outline" size={64} color="#ccc" />
                            <Text style={styles.placeholderText}>No image selected</Text>
                        </View>
                    )}
                </View>

                <View style={styles.buttonRow}>
                    <TouchableOpacity style={styles.cameraButton} onPress={() => pickImage(true)}>
                        <Ionicons name="camera" size={24} color="#fff" />
                        <Text style={styles.buttonText}>Camera</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.galleryButton} onPress={() => pickImage(false)}>
                        <Ionicons name="images" size={24} color="#2e7d32" />
                        <Text style={styles.galleryButtonText}>Gallery</Text>
                    </TouchableOpacity>
                </View>

                {image && !result && (
                    <TouchableOpacity
                        style={styles.analyzeButton}
                        onPress={analyzeImage}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.analyzeButtonText}>Analyze Crop Health</Text>
                        )}
                    </TouchableOpacity>
                )}

                {result && (
                    <View style={styles.resultCard}>
                        <Text style={styles.resultTitle}>Analysis Result</Text>

                        <View style={styles.resultRow}>
                            <Text style={styles.resultLabel}>Crop Detected:</Text>
                            <Text style={styles.resultValue}>{result.cropType?.toUpperCase() || "Unknown"}</Text>
                        </View>

                        <View style={styles.resultRow}>
                            <Text style={styles.resultLabel}>Health Status:</Text>
                            <Text style={[
                                styles.resultValue,
                                { color: result.healthStatus === 'healthy' ? '#2e7d32' : '#c62828' }
                            ]}>
                                {result.healthStatus?.toUpperCase() || "N/A"}
                            </Text>
                        </View>

                        {result.diseases && result.diseases.length > 0 && (
                            <View style={styles.diseaseSection}>
                                <Text style={styles.diseaseHeader}>Detected Issues:</Text>
                                {result.diseases.map((disease: any, idx: number) => (
                                    <Text key={idx} style={styles.diseaseItem}>
                                        • {disease.name} ({(disease.confidence * 100).toFixed(1)}%)
                                    </Text>
                                ))}
                            </View>
                        )}

                        <TouchableOpacity style={styles.resetButton} onPress={() => { setImage(null); setResult(null); }}>
                            <Text style={styles.resetButtonText}>Scan Another</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#fff" },
    content: { padding: 20, alignItems: "center" },
    title: { fontSize: 24, fontWeight: "bold", color: "#333", marginTop: 20 },
    subtitle: { fontSize: 16, color: "#666", marginBottom: 30, textAlign: "center" },
    imageContainer: {
        width: "100%",
        aspectRatio: 1,
        backgroundColor: "#f5f5f5",
        borderRadius: 16,
        overflow: "hidden",
        marginBottom: 20,
        borderWidth: 1,
        borderColor: "#e0e0e0",
        borderStyle: "dashed",
    },
    image: { width: "100%", height: "100%" },
    placeholder: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    placeholderText: { color: "#999", marginTop: 10, fontSize: 16 },
    buttonRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        width: "100%",
        marginBottom: 20,
    },
    cameraButton: {
        backgroundColor: "#2e7d32",
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        padding: 15,
        borderRadius: 12,
        marginRight: 10,
    },
    galleryButton: {
        backgroundColor: "#e8f5e9",
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        padding: 15,
        borderRadius: 12,
        marginLeft: 10,
    },
    buttonText: { color: "#fff", fontWeight: "bold", marginLeft: 8, fontSize: 16 },
    galleryButtonText: { color: "#2e7d32", fontWeight: "bold", marginLeft: 8, fontSize: 16 },
    analyzeButton: {
        backgroundColor: "#1565c0",
        width: "100%",
        padding: 16,
        borderRadius: 12,
        alignItems: "center",
    },
    analyzeButtonText: { color: "#fff", fontWeight: "bold", fontSize: 18 },
    resultCard: {
        width: "100%",
        backgroundColor: "#f9fbe7",
        padding: 20,
        borderRadius: 16,
        marginTop: 20,
        borderWidth: 1,
        borderColor: "#e6ee9c",
    },
    resultTitle: { fontSize: 20, fontWeight: "bold", color: "#33691e", marginBottom: 15 },
    resultRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
    resultLabel: { fontSize: 16, color: "#555", fontWeight: "600" },
    resultValue: { fontSize: 16, fontWeight: "bold" },
    diseaseSection: { marginTop: 10, padding: 10, backgroundColor: "#fff3e0", borderRadius: 8 },
    diseaseHeader: { fontWeight: "bold", color: "#e65100", marginBottom: 5 },
    diseaseItem: { color: "#e65100", fontSize: 14, marginBottom: 2 },
    resetButton: {
        marginTop: 20,
        alignItems: "center",
        padding: 12,
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 8,
    },
    resetButtonText: { color: "#555", fontWeight: "bold" }
});
