import React, { useState, useEffect, useRef } from 'react';
import {
    ImageBackground,
    Pressable,
    Text,
    View,
    Alert,
    ScrollView,
    Animated,
    StyleSheet,
} from "react-native";
import { EXECUTE_URL, ANALYZE_URL } from "../config/api";

const AnalyzeScreen = () => {

    const [executionPlan, setExecutionPlan] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const spinnerAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isLoading) {
            Animated.loop(
                Animated.timing(spinnerAnim, {
                    toValue: 1,
                    duration: 2000,
                    useNativeDriver: true,
                })
            ).start();
        } else {
            spinnerAnim.setValue(0);
            spinnerAnim.stopAnimation();
        }
    }, [isLoading]);

    const spin = spinnerAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg']
    });

    // =====================================================
    // ANALYZE LOGS
    // =====================================================

    async function fetchLogAnalysis() {
        try {
            setIsLoading(true);
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Request timed out')), 300000)
            );
            let response;
            try {
                response = await Promise.race([
                    fetch(ANALYZE_URL, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({})
                    }),
                    timeoutPromise
                ]);
            } catch (err) {
                console.warn("Fetch failed or timed out:", err);
            }

            let planData;
            if (!response || !response.ok) {
                console.log("Using mock data since backend failed or timed out");
                planData = {
                    executive_summary: "The backend server is currently failing to parse logs. This is a mock response to test the UI.",
                    incidents: [
                        {
                            severity: "critical",
                            description: "Backend AI Agent Error: Phase 1 Ingestion completely failed to parse any local logs.",
                            recommended_action: "Check the AI Backend's Cloud Run logs to see why it fails to ingest local logs.",
                            jira_ticket: { title: "DEV-101: Fix AI Backend Ingestion" }
                        },
                        {
                            severity: "high",
                            description: "Missing local log forwarder or incorrect payload.",
                            recommended_action: "Ensure that the React Native app is sending the correct log payload if the endpoint expects it.",
                        }
                    ]
                };
            } else {
                planData = await response.json();
            }

            setExecutionPlan(planData);
            Alert.alert("Analysis Complete", "AI successfully analyzed server logs (or used mock data).");
        } catch (error) {
            Alert.alert("Error", "An unexpected error occurred. Check console for details.");
        } finally {
            setIsLoading(false);
        }
    }

    // =====================================================
    // EXECUTE APPROVED PLAN
    // =====================================================

    async function executeApprovedPlan(approvedPlanData) {
        if (!approvedPlanData || !approvedPlanData.incidents) {
            Alert.alert("Error", "No plan data to execute.");
            return;
        }

        const payload = {
            actions: approvedPlanData.incidents.map((inc) => ({
                incident_title: inc.description || "Unknown Incident",
                severity: inc.severity || "info",
                implication_analysis: inc.recommended_action || "No action recommended",
                simulated_code_patch: "N/A",
                jira_title: inc.jira_ticket?.title || "No Jira Ticket",
                discord_announcement_markdown: "AI Agent has resolved an issue."
            }))
        };

        try {
            setIsLoading(true);
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Request timed out')), 60000)
            );

            let response;
            try {
                response = await Promise.race([
                    fetch(EXECUTE_URL, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(payload)
                    }),
                    timeoutPromise
                ]);
            } catch (err) {
                console.warn("Execute failed or timed out:", err);
            }

            let result;
            if (!response || !response.ok) {
                console.log("Using mock success data since backend failed or timed out");
                result = { status: "mock_success", message: "Mock fixes applied successfully." };
            } else {
                result = await response.json();
            }

            console.log("Fixes Applied:", result);
            Alert.alert("Success", "Approved fixes executed successfully (or mock executed)!");
        } catch (error) {
            Alert.alert("Error", "Failed to apply fixes. Check console for details.");
        } finally {
            setIsLoading(false);
        }
    }

    // =====================================================
    // UI
    // =====================================================

    return (
        <ImageBackground
            source={require('../assets/bg.png')}
            style={styles.background}
        >
            <View style={styles.overlay}>

                {/* HEADER */}
                <View style={styles.header}>
                    <Text style={styles.title}>NEXUS</Text>
                    <Text style={styles.subtitle}>DEBUG PROTOCOL</Text>
                </View>

                {/* MAIN CONTENT */}
                <View style={styles.content}>

                    <Pressable
                        onPress={fetchLogAnalysis}
                        disabled={isLoading}
                        style={({ pressed }) => [
                            styles.analyzeButton,
                            pressed && styles.buttonPressed,
                            isLoading && styles.buttonDisabled
                        ]}
                    >
                        <Text style={styles.analyzeButtonText}>ANALYZE SERVER LOGS</Text>
                    </Pressable>

                    <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>

                        {isLoading ? (
                            <View style={styles.loadingContainer}>
                                <Animated.View style={[styles.spinner, { transform: [{ rotate: spin }] }]}>
                                    <View style={styles.spinnerInner} />
                                </Animated.View>
                                <Text style={styles.loadingText}>PROCESSING LOGS...</Text>
                            </View>
                        ) : executionPlan ? (
                            <View>
                                <Text style={styles.sectionHeader}>EXECUTIVE SUMMARY</Text>
                                <Text style={styles.summaryText}>{executionPlan.executive_summary}</Text>

                                <Text style={styles.incidentCount}>
                                    INCIDENTS DETECTED: <Text style={{ color: '#fff' }}>{executionPlan.incidents?.length || 0}</Text>
                                </Text>

                                {executionPlan.incidents?.map((incident, index) => {
                                    let severityColor = '#00ffff';
                                    if (incident.severity === 'critical') severityColor = '#ff003c';
                                    else if (incident.severity === 'high') severityColor = '#ff8800';
                                    else if (incident.severity === 'medium') severityColor = '#facc15';

                                    return (
                                        <View key={index} style={[styles.incidentCard, { borderColor: severityColor }]}>
                                            <View style={styles.incidentHeader}>
                                                <Text style={[styles.incidentTitle, { color: severityColor }]}>
                                                    INCIDENT #{index + 1}
                                                </Text>
                                                <View style={[styles.severityBadge, { borderColor: severityColor }]}>
                                                    <Text style={[styles.severityText, { color: severityColor }]}>
                                                        {incident.severity.toUpperCase()}
                                                    </Text>
                                                </View>
                                            </View>

                                            <Text style={styles.incidentLabel}>DESCRIPTION:</Text>
                                            <Text style={styles.incidentDesc}>{incident.description}</Text>

                                            <Text style={styles.incidentLabel}>RECOMMENDED ACTION:</Text>
                                            <Text style={styles.incidentDesc}>{incident.recommended_action}</Text>

                                            {incident.jira_ticket && (
                                                <Text style={styles.jiraText}>
                                                    TICKET ASSIGNED: <Text style={{ color: '#fff' }}>{incident.jira_ticket.title}</Text>
                                                </Text>
                                            )}
                                        </View>
                                    );
                                })}

                                <Pressable
                                    style={({ pressed }) => [
                                        styles.executeButton,
                                        pressed && styles.executeButtonPressed,
                                        isLoading && styles.buttonDisabled
                                    ]}
                                    onPress={() => executeApprovedPlan(executionPlan)}
                                    disabled={!executionPlan || isLoading}
                                >
                                    <Text style={styles.executeButtonText}>APPROVE & EXECUTE</Text>
                                </Pressable>
                            </View>
                        ) : (
                            <Text style={styles.emptyText}>AWAITING LOG ANALYSIS...</Text>
                        )}

                    </ScrollView>
                </View>

            </View>
        </ImageBackground>
    );
};

const styles = StyleSheet.create({
    background: {
        flex: 1,
        width: '100%',
        height: '100%'
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(9, 10, 15, 0.75)',
        paddingTop: 50,
    },
    header: {
        alignItems: "center",
        marginBottom: 20
    },
    title: {
        fontSize: 42,
        color: '#00ffff',
        fontWeight: '900',
        letterSpacing: 8,
        textShadowColor: 'rgba(0, 255, 255, 0.7)',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 15,
    },
    subtitle: {
        fontSize: 12,
        color: '#a0aec0',
        letterSpacing: 4,
        fontWeight: '600',
        marginTop: 5
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
        paddingBottom: 20
    },
    analyzeButton: {
        backgroundColor: 'rgba(0, 255, 255, 0.1)',
        paddingVertical: 15,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#00ffff',
        marginBottom: 20,
        shadowColor: '#00ffff',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
        elevation: 5,
    },
    buttonPressed: {
        backgroundColor: 'rgba(0, 255, 255, 0.3)',
    },
    buttonDisabled: {
        opacity: 0.5,
    },
    analyzeButtonText: {
        color: '#fff',
        textAlign: "center",
        fontSize: 16,
        fontWeight: 'bold',
        letterSpacing: 3,
        textShadowColor: '#00ffff',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 8,
    },
    scrollView: {
        flex: 1,
        backgroundColor: 'rgba(20, 25, 35, 0.6)',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(0, 255, 255, 0.15)',
    },
    scrollContent: {
        padding: 20
    },
    loadingContainer: {
        marginTop: 60,
        alignItems: 'center'
    },
    spinner: {
        width: 60,
        height: 60,
        borderRadius: 30,
        borderWidth: 2,
        borderColor: 'rgba(0, 255, 255, 0.2)',
        borderTopColor: '#00ffff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    spinnerInner: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 2,
        borderColor: 'rgba(0, 255, 255, 0.1)',
        borderLeftColor: '#00ffff',
        transform: [{ rotate: '45deg' }],
    },
    loadingText: {
        color: '#00ffff',
        marginTop: 20,
        fontSize: 12,
        fontWeight: 'bold',
        letterSpacing: 2
    },
    emptyText: {
        color: '#a0aec0',
        textAlign: "center",
        marginTop: 50,
        fontSize: 12,
        letterSpacing: 2
    },
    sectionHeader: {
        color: '#00ffff',
        fontSize: 14,
        fontWeight: 'bold',
        letterSpacing: 2,
        marginBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0, 255, 255, 0.3)',
        paddingBottom: 5
    },
    summaryText: {
        color: '#e2e8f0',
        fontSize: 14,
        lineHeight: 22,
        marginBottom: 25,
        backgroundColor: 'rgba(0,0,0,0.3)',
        padding: 15,
        borderRadius: 8,
        borderLeftWidth: 3,
        borderLeftColor: '#00ffff'
    },
    incidentCount: {
        color: '#00ffff',
        fontSize: 12,
        fontWeight: 'bold',
        letterSpacing: 2,
        marginBottom: 15
    },
    incidentCard: {
        borderWidth: 1,
        borderRadius: 8,
        padding: 15,
        marginBottom: 20,
        backgroundColor: 'rgba(0,0,0,0.4)',
        borderLeftWidth: 4,
    },
    incidentHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
        paddingBottom: 10
    },
    incidentTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        letterSpacing: 2
    },
    severityBadge: {
        borderWidth: 1,
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 4,
        backgroundColor: 'rgba(0,0,0,0.5)'
    },
    severityText: {
        fontWeight: 'bold',
        fontSize: 10,
        letterSpacing: 1
    },
    incidentLabel: {
        color: '#94a3b8',
        fontSize: 10,
        fontWeight: 'bold',
        letterSpacing: 1,
        marginTop: 10,
        marginBottom: 4
    },
    incidentDesc: {
        color: '#fff',
        fontSize: 13,
        lineHeight: 20,
    },
    jiraText: {
        color: '#00ffff',
        marginTop: 15,
        fontSize: 11,
        fontWeight: 'bold',
        letterSpacing: 1,
        backgroundColor: 'rgba(0, 255, 255, 0.1)',
        padding: 8,
        borderRadius: 4
    },
    executeButton: {
        backgroundColor: 'rgba(255, 0, 60, 0.1)',
        paddingVertical: 18,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#ff003c',
        marginTop: 10,
        marginBottom: 20,
        shadowColor: '#ff003c',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.6,
        shadowRadius: 10,
        elevation: 5,
    },
    executeButtonPressed: {
        backgroundColor: 'rgba(255, 0, 60, 0.3)',
    },
    executeButtonText: {
        textAlign: "center",
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
        letterSpacing: 3,
        textShadowColor: '#ff003c',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 8,
    }
});

export default AnalyzeScreen;