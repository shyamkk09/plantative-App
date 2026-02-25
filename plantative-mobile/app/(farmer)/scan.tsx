import React, { useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    Image,
    ScrollView,
    Alert,
    ActivityIndicator,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { useRouter } from "expo-router";
import { Button } from "../../src/components/Button";
import { Card } from "../../src/components/Card";
import { COLORS, SPACING, RADIUS } from "../../src/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/services/api";

export default function ScanScreen() {
    const router = useRouter();
    const [image, setImage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const pickImage = async (source: 'camera' | 'library') => {
        try {
            let result;
            if (source === 'camera') {
                const { status } = await ImagePicker.requestCameraPermissionsAsync();
                if (status !== 'granted') {
                    Alert.alert("Permission Denied", "Camera access is required to take photos.");
                    return;
                }
                result = await ImagePicker.launchCameraAsync({
                    allowsEditing: true,
                    aspect: [4, 3],
                    quality: 1,
                });
            } else {
                const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                if (status !== 'granted') {
                    Alert.alert("Permission Denied", "Gallery access is required to pick photos.");
                    return;
                }
                result = await ImagePicker.launchImageLibraryAsync({
                    allowsEditing: true,
                    aspect: [4, 3],
                    quality: 1,
                });
            }

            if (!result.canceled) {
                // [CLEANUP] Compression logic
                const manipResult = await ImageManipulator.manipulateAsync(
                    result.assets[0].uri,
                    [{ resize: { width: 1000 } }],
                    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
                );
                setImage(manipResult.uri);
            }
        } catch (error) {
            console.error("Image pick error:", error);
            Alert.alert("Error", "Failed to pick image.");
        }
    };

    const handleUpload = async () => {
        if (!image) return;

        try {
            setLoading(true);
            setUploadProgress(0.1); // Small jump to show activity

            const formData = new FormData();
            const filename = image.split('/').pop() || 'upload.jpg';
            const match = /\.(\w+)$/.exec(filename);
            let ext = match ? match[1].toLowerCase() : '';
            if (ext === 'jpg') ext = 'jpeg';
            const type = ext ? `image/${ext}` : `image/jpeg`;

            formData.append('image', {
                uri: image,
                name: filename,
                type: type,
            } as any);

            // Add dummy location data for now as required by backend schema
            formData.append('latitude', '12.9716');
            formData.append('longitude', '77.5946');

            const response = await api.post("/crops/analyze", formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                onUploadProgress: (progressEvent) => {
                    if (progressEvent.total) {
                        const progress = progressEvent.loaded / progressEvent.total;
                        setUploadProgress(progress);
                    }
                },
            });

            Alert.alert("Success", "Analysis submitted successfully!");
            // Redirect to history or specific report
            router.replace("/(farmer)/history");
        } catch (error: any) {
            console.error("Upload error:", error);
            Alert.alert("Error", error.response?.data?.error?.message || "Failed to submit analysis.");
        } finally {
            setLoading(false);
            setUploadProgress(0);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Text style={styles.title}>New Health Scan</Text>
            <Text style={styles.subtitle}>Capture a clear image of the animal or affected area.</Text>

            <Card style={styles.imageCard}>
                {image ? (
                    <View style={styles.previewContainer}>
                        <Image source={{ uri: image }} style={styles.previewImage} />
                        <Button
                            title="Remove"
                            variant="danger"
                            size="sm"
                            onPress={() => setImage(null)}
                            style={styles.removeButton}
                        />
                    </View>
                ) : (
                    <View style={styles.placeholderContainer}>
                        <Ionicons name="image-outline" size={64} color={COLORS.border} />
                        <Text style={styles.placeholderText}>No image selected</Text>
                    </View>
                )}
            </Card>

            {!image ? (
                <View style={styles.buttonRow}>
                    <Button
                        title="Camera"
                        variant="primary"
                        onPress={() => pickImage('camera')}
                        style={styles.actionButton}
                        icon={<Ionicons name="camera" size={20} color={COLORS.white} />}
                    />
                    <Button
                        title="Gallery"
                        variant="outline"
                        onPress={() => pickImage('library')}
                        style={styles.actionButton}
                        icon={<Ionicons name="images" size={20} color={COLORS.primary} />}
                    />
                </View>
            ) : (
                <View style={styles.submitContainer}>
                    {loading && (
                        <View style={styles.progressContainer}>
                            <Text style={styles.progressText}>Uploading: {Math.round(uploadProgress * 100)}%</Text>
                            <View style={styles.progressBar}>
                                <View style={[styles.progressFill, { width: `${uploadProgress * 100}%` }]} />
                            </View>
                        </View>
                    )}
                    <Button
                        title="Submit for AI Analysis"
                        onPress={handleUpload}
                        loading={loading}
                        size="lg"
                        style={styles.submitButton}
                    />
                </View>
            )}

            {/* Instructions */}
            <Card variant="outlined" style={styles.instructionCard}>
                <Text style={styles.instructionTitle}>Tips for better accuracy:</Text>
                <View style={styles.instructionItem}>
                    <Ionicons name="sunny" size={16} color={COLORS.primary} />
                    <Text style={styles.instructionText}>Ensure good natural lighting.</Text>
                </View>
                <View style={styles.instructionItem}>
                    <Ionicons name="expand" size={16} color={COLORS.primary} />
                    <Text style={styles.instructionText}>Focus on the affected area.</Text>
                </View>
                <View style={styles.instructionItem}>
                    <Ionicons name="hand-right" size={16} color={COLORS.primary} />
                    <Text style={styles.instructionText}>Keep the camera steady.</Text>
                </View>
            </Card>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        padding: SPACING.lg,
    },
    title: {
        fontSize: 24,
        fontWeight: "800",
        color: COLORS.text,
    },
    subtitle: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginBottom: SPACING.xl,
    },
    imageCard: {
        height: 300,
        justifyContent: "center",
        alignItems: "center",
        overflow: "hidden",
        marginBottom: SPACING.xl,
        padding: 0,
    },
    placeholderContainer: {
        alignItems: "center",
    },
    placeholderText: {
        marginTop: SPACING.sm,
        color: COLORS.textSecondary,
        fontWeight: "600",
    },
    previewContainer: {
        width: "100%",
        height: "100%",
        position: "relative",
    },
    previewImage: {
        width: "100%",
        height: "100%",
        resizeMode: "cover",
    },
    removeButton: {
        position: "absolute",
        top: 10,
        right: 10,
        opacity: 0.9,
    },
    buttonRow: {
        flexDirection: "row",
        gap: SPACING.md,
    },
    actionButton: {
        flex: 1,
    },
    submitContainer: {
        marginTop: SPACING.md,
    },
    submitButton: {
        width: "100%",
    },
    progressContainer: {
        marginBottom: SPACING.md,
    },
    progressText: {
        fontSize: 14,
        fontWeight: "600",
        color: COLORS.text,
        marginBottom: SPACING.xs,
    },
    progressBar: {
        height: 8,
        backgroundColor: COLORS.border,
        borderRadius: 4,
        overflow: "hidden",
    },
    progressFill: {
        height: "100%",
        backgroundColor: COLORS.primary,
    },
    instructionCard: {
        marginTop: SPACING.xxl,
        backgroundColor: "transparent",
    },
    instructionTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: COLORS.text,
        marginBottom: SPACING.md,
    },
    instructionItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginBottom: SPACING.sm,
    },
    instructionText: {
        fontSize: 14,
        color: COLORS.textSecondary,
    },
});
