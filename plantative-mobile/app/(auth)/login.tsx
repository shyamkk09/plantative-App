import {
    View,
    Text,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    Image,
    ScrollView,
} from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { authService } from "../../services/auth.service";
import { useAuth } from "../../src/store/auth.store";
import { Button } from "../../src/components/Button";
import { Input } from "../../src/components/Input";
import { Card } from "../../src/components/Card";
import { COLORS, SPACING } from "../../src/constants/theme";

export default function Login() {
    const router = useRouter();
    const { login: setAuth } = useAuth();

    const [isOfficer, setIsOfficer] = useState(false);
    const [loading, setLoading] = useState(false);

    // Farmer State
    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState("");
    const [otpSent, setOtpSent] = useState(false);

    // Officer State
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const handleSendOtp = async () => {
        if (!phone || phone.length < 10) {
            alert("Please enter a valid mobile number.");
            return;
        }
        try {
            setLoading(true);
            await authService.sendOtp({ phone });
            setOtpSent(true);
            alert("OTP Sent! Check your server terminal.");
        } catch (error: any) {
            alert(error.response?.data?.error?.message || "Failed to send OTP");
        } finally {
            setLoading(false);
        }
    };

    const handleFarmerLogin = async () => {
        if (!otp || otp.length < 6) {
            alert("Please enter a valid 6-digit OTP.");
            return;
        }
        try {
            setLoading(true);
            const res = await authService.verifyOtp({ phone, otp });
            const token = res.data.tokens.accessToken;
            await setAuth(token, "farmer");
        } catch (error: any) {
            alert(error.response?.data?.error?.message || "OTP Verification failed");
        } finally {
            setLoading(false);
        }
    };

    const handleOfficerLogin = async () => {
        if (!email || !password) {
            alert("Please enter both email and password.");
            return;
        }
        try {
            setLoading(true);
            const res = await authService.login({ email, password });
            const token = res.data.tokens.accessToken;
            const role = res.data.user.role || "officer";
            await setAuth(token, role as any);
        } catch (error: any) {
            alert(error.response?.data?.error?.message || "Login failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.container}
        >
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <Text style={styles.title}>Plantative</Text>
                    <Text style={styles.subtitle}>AI-Powered Livestock Monitoring</Text>
                </View>

                <Card style={styles.card}>
                    <View style={styles.toggleContainer}>
                        <Button
                            title="Farmer"
                            variant={!isOfficer ? "primary" : "outline"}
                            onPress={() => setIsOfficer(false)}
                            style={styles.toggleButton}
                        />
                        <Button
                            title="Officer"
                            variant={isOfficer ? "primary" : "outline"}
                            onPress={() => setIsOfficer(true)}
                            style={styles.toggleButton}
                        />
                    </View>

                    {!isOfficer ? (
                        <View>
                            <Input
                                label="Mobile Number"
                                placeholder="+1234567890"
                                keyboardType="phone-pad"
                                value={phone}
                                onChangeText={setPhone}
                                editable={!otpSent}
                            />

                            {otpSent && (
                                <Input
                                    label="OTP Code"
                                    placeholder="123456"
                                    keyboardType="number-pad"
                                    maxLength={6}
                                    value={otp}
                                    onChangeText={setOtp}
                                />
                            )}

                            <Button
                                title={otpSent ? "Verify & Login" : "Send OTP"}
                                onPress={otpSent ? handleFarmerLogin : handleSendOtp}
                                loading={loading}
                                style={styles.submitButton}
                            />

                            {otpSent && (
                                <Button
                                    title="Change Number"
                                    variant="outline"
                                    onPress={() => setOtpSent(false)}
                                    style={styles.changeNumberButton}
                                />
                            )}
                        </View>
                    ) : (
                        <View>
                            <Input
                                label="Email Address"
                                placeholder="officer@plantative.ai"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                value={email}
                                onChangeText={setEmail}
                            />

                            <Input
                                label="Password"
                                placeholder="••••••••"
                                secureTextEntry
                                value={password}
                                onChangeText={setPassword}
                            />

                            <Button
                                title="Login to Portal"
                                onPress={handleOfficerLogin}
                                loading={loading}
                                style={styles.submitButton}
                            />
                        </View>
                    )}
                </Card>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: "center",
        padding: SPACING.lg,
    },
    header: {
        alignItems: "center",
        marginBottom: SPACING.xxl,
    },
    title: {
        fontSize: 40,
        fontWeight: "800",
        color: COLORS.primary,
        letterSpacing: -1,
    },
    subtitle: {
        fontSize: 16,
        color: COLORS.primaryLight,
        fontWeight: "600",
        marginTop: 4,
    },
    card: {
        padding: SPACING.lg,
    },
    toggleContainer: {
        flexDirection: "row",
        gap: SPACING.sm,
        marginBottom: SPACING.lg,
    },
    toggleButton: {
        flex: 1,
    },
    submitButton: {
        marginTop: SPACING.md,
    },
    changeNumberButton: {
        marginTop: SPACING.md,
        borderWidth: 0,
    },
});
