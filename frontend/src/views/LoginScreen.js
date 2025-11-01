"use client"

import { useState, useEffect } from "react"
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { Ionicons } from "@expo/vector-icons"
import { AuthViewModel } from "../viewmodels/AuthViewModel"
import { UserViewModel } from "../viewmodels/UserViewModel"
import { Loading } from "../components/Loading"

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("juan@example.com")
  const [password, setPassword] = useState("123456")
  const [loading, setLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState("Autenticando...")
  const [showPassword, setShowPassword] = useState(false)
  const [fadeAnim] = useState(new Animated.Value(0))
  const [slideAnim] = useState(new Animated.Value(50))
  const [scaleAnim] = useState(new Animated.Value(0.9))

  const authViewModel = new AuthViewModel()
  const userViewModel = new UserViewModel()

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start()
  }, [])

 const handleLogin = async () => {
  if (!email || !password) {
    Alert.alert("Error", "Por favor completa todos los campos")
    return
  }

  setLoading(true)
  const startTime = Date.now()

  // Primero autenticamos
  const authResult = await authViewModel.login(email, password)

  if (authResult.success) {
    // 🔥 CARGAR USUARIO COMPLETO DESDE EL BACKEND (con imagen actualizada)
    try {
      const userCompleto = await userViewModel.getUserById(authResult.user.id)
      
      if (userCompleto.success) {
        // Usar los datos completos del usuario
        const userData = {
          ...authResult.user,
          ...userCompleto.user,
          token: authResult.token // Mantener el token
        }
        
        console.log('👤 Usuario completo cargado:', userData.name)
        console.log('🖼️  Imagen:', userData.imageUrl ? 'Sí tiene' : 'No tiene')
        
        // 🔥 GUARDAR USUARIO COMPLETO EN GLOBAL
        global.currentUser = userData
        
        // Luego cargamos la lista de usuarios
        const usersResult = await userViewModel.fetchUsers()
        
        // Asegurar que el loading se muestre al menos 1.8 segundos
        const elapsedTime = Date.now() - startTime
        const remainingTime = Math.max(0, 1800 - elapsedTime)

        setTimeout(() => {
          navigation.replace("Home", { 
            user: userData, 
            skipInitialLoading: true,
            preloadedUsers: usersResult.success ? usersResult.users : []
          })
        }, remainingTime)
      } else {
        throw new Error('No se pudo cargar usuario completo')
      }
    } catch (error) {
      console.error('❌ Error al cargar usuario completo:', error)
      
      // Fallback: usar datos del login
      global.currentUser = authResult.user
      
      const usersResult = await userViewModel.fetchUsers()
      const elapsedTime = Date.now() - startTime
      const remainingTime = Math.max(0, 1800 - elapsedTime)

      setTimeout(() => {
        navigation.replace("Home", { 
          user: authResult.user, 
          skipInitialLoading: true,
          preloadedUsers: usersResult.success ? usersResult.users : []
        })
      }, remainingTime)
    }
  } else {
    setLoading(false)
    Alert.alert("Error", authResult.error || "Credenciales inválidas")
  }
}
  if (loading) {
    return <Loading message="Autenticando..." />
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
      <LinearGradient colors={["#667eea", "#764ba2", "#667eea"]} style={styles.gradient}>
        {/* Formas decorativas en el fondo */}
        <View style={styles.backgroundShape1} />
        <View style={styles.backgroundShape2} />
        <View style={styles.backgroundShape3} />
        
        <Animated.View
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [
                { translateY: slideAnim },
                { scale: scaleAnim }
              ],
            },
          ]}
        >
          {/* Contenedor blanco con sombra */}
          <View style={styles.whiteContainer}>
            <View style={styles.header}>
              <View style={styles.iconContainer}>
                <LinearGradient
                  colors={["#667eea", "#764ba2"]}
                  style={styles.iconGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Ionicons name="person-circle" size={64} color="white" />
                </LinearGradient>
              </View>
              <Text style={styles.title}>Bienvenido</Text>
              <Text style={styles.subtitle}>Inicia sesión para continuar</Text>
            </View>

            <View style={styles.form}>
              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={20} color="#667eea" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email"
                  placeholderTextColor="#999"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed-outline" size={20} color="#667eea" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Contraseña"
                  placeholderTextColor="#999"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                  <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={20} color="#667eea" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.buttonContainer} onPress={handleLogin} activeOpacity={0.8}>
                <LinearGradient
                  colors={["#667eea", "#764ba2"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.button}
                >
                  <Text style={styles.buttonText}>Iniciar Sesión</Text>
                  <Ionicons name="arrow-forward" size={20} color="white" />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </LinearGradient>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  backgroundShape1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(255,255,255,0.1)',
    top: -100,
    right: -100,
  },
  backgroundShape2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.08)',
    bottom: -50,
    left: -50,
  },
  backgroundShape3: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.06)',
    top: '50%',
    right: -30,
  },
  content: {
    width: '100%',
    paddingHorizontal: 24,
  },
  whiteContainer: {
    backgroundColor: 'white',
    borderRadius: 30,
    padding: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 10,
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  iconContainer: {
    marginBottom: 20,
    borderRadius: 50,
    overflow: 'hidden',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  iconGradient: {
    padding: 20,
    borderRadius: 50,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#1A1A1A",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
  },
  form: {
    marginBottom: 24,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8F9FA",
    borderRadius: 16,
    marginBottom: 16,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: '#F0F0F0',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    padding: 16,
    fontSize: 16,
    color: "#1A1A1A",
  },
  eyeIcon: {
    padding: 8,
  },
  buttonContainer: {
    marginTop: 8,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#667eea",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  button: {
    flexDirection: "row",
    padding: 18,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },
  hintContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F0F4FF",
    padding: 12,
    borderRadius: 12,
    gap: 8,
  },
  hint: {
    color: "#667eea",
    fontSize: 13,
    fontWeight: "500",
    flex: 1,
  },
})