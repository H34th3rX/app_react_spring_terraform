"use client"

import { useState, useEffect, useRef } from "react"
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Image,
} from "react-native"
import { UserViewModel } from "../viewmodels/UserViewModel"
import { LinearGradient } from "expo-linear-gradient"
import Ionicons from "@expo/vector-icons/Ionicons"
import * as ImagePicker from 'expo-image-picker'
import { userAPI } from '../services/api'

export default function UserFormScreen({ navigation, route }) {
  const user = route.params?.user
  const onSave = route.params?.onSave
  const isEdit = !!user

  const [name, setName] = useState(user?.name || "")
  const [email, setEmail] = useState(user?.email || "")
  const [password, setPassword] = useState("")
  const [imageUri, setImageUri] = useState(user?.imageUrl || "")
  const [imageUrl, setImageUrl] = useState(user?.imageUrl || "")
  const [loading, setLoading] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)

  // Animaciones
  const fadeAnim = useRef(new Animated.Value(0)).current
  const slideAnim = useRef(new Animated.Value(30)).current
  const headerAnim = useRef(new Animated.Value(-100)).current
  const buttonScale = useRef(new Animated.Value(1)).current
  const imageScale = useRef(new Animated.Value(0)).current

  const userViewModel = new UserViewModel()

  useEffect(() => {
    // Solicitar permisos de cámara y galería
    requestPermissions()
    
    navigation.setOptions({
      headerShown: false,
    })

    // Animación de entrada
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 30,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.spring(headerAnim, {
        toValue: 0,
        tension: 30,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.spring(imageScale, {
        toValue: 1,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start()
  }, [])

  const requestPermissions = async () => {
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync()
    const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    
    if (cameraStatus !== 'granted' || mediaStatus !== 'granted') {
      console.warn('⚠️ Permisos de cámara/galería no concedidos')
    }
  }

  const pickImage = async (source) => {
    try {
      let result
      
      if (source === 'camera') {
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'], // Cambiado de MediaTypeOptions.Images
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.7,
        })
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'], // Cambiado de MediaTypeOptions.Images
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.7,
        })
      }

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedImage = result.assets[0].uri
        console.log('📷 Imagen seleccionada:', selectedImage)
        
        setImageUri(selectedImage)
        
        // Animar la imagen cuando se selecciona
        Animated.sequence([
          Animated.timing(imageScale, {
            toValue: 0.8,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.spring(imageScale, {
            toValue: 1,
            tension: 20,
            friction: 7,
            useNativeDriver: true,
          }),
        ]).start()
      }
    } catch (error) {
      console.error('❌ Error al seleccionar imagen:', error)
      Alert.alert('Error', 'No se pudo seleccionar la imagen')
    }
  }

  const showImageOptions = () => {
    Alert.alert(
      'Seleccionar Imagen',
      'Elige una opción',
      [
        {
          text: 'Cámara',
          onPress: () => pickImage('camera'),
        },
        {
          text: 'Galería',
          onPress: () => pickImage('gallery'),
        },
        {
          text: 'Cancelar',
          style: 'cancel',
        },
      ],
      { cancelable: true }
    )
  }

  const validateForm = () => {
    const newErrors = {}

    if (!name || name.trim().length < 2) {
      newErrors.name = "El nombre debe tener al menos 2 caracteres"
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!email || !emailRegex.test(email)) {
      newErrors.email = "Por favor ingresa un email válido"
    }

    if (!isEdit && (!password || password.length < 6)) {
      newErrors.password = "La contraseña debe tener al menos 6 caracteres"
    }

    if (password && password.length > 0 && password.length < 6) {
      newErrors.password = "La contraseña debe tener al menos 6 caracteres"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

    const handleSave = async () => {
  setErrors({})

  if (!validateForm()) {
    Animated.sequence([
      Animated.timing(buttonScale, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(buttonScale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start()
    return
  }

  setLoading(true)
  let finalImageUrl = null

  try {
    // Procesar imagen si existe
    if (imageUri && !imageUri.startsWith('http') && !imageUri.startsWith('data:')) {
      console.log('📤 Procesando imagen...')
      setUploadingImage(true)
      
      try {
        finalImageUrl = await userAPI.uploadImage(imageUri)
        console.log('✅ Imagen convertida')
      } catch (error) {
        console.error('❌ Error imagen:', error)
        
        const continuar = await new Promise((resolve) => {
          Alert.alert(
            'Error al procesar imagen',
            '¿Continuar sin imagen?',
            [
              { text: 'Cancelar', onPress: () => resolve(false), style: 'cancel' },
              { text: 'Continuar', onPress: () => resolve(true) },
            ]
          )
        })
        
        if (!continuar) {
          setLoading(false)
          setUploadingImage(false)
          return
        }
        
        finalImageUrl = null
      } finally {
        setUploadingImage(false)
      }
    } else if (imageUri && (imageUri.startsWith('http') || imageUri.startsWith('data:'))) {
      finalImageUrl = imageUri
    }

    const userData = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: password || undefined,
      imageUrl: finalImageUrl,
    }

    console.log('💾 Guardando usuario...')

    const result = isEdit 
      ? await userViewModel.updateUser(user.id, userData) 
      : await userViewModel.createUser(userData)

    if (result.success) {
      console.log('✅ Usuario guardado exitosamente')
      
      // 🔥 SI ES EL USUARIO LOGUEADO, ACTUALIZAR GLOBAL
      if (global.currentUser && global.currentUser.id === result.user.id) {
        console.log('🔄 Actualizando usuario en global')
        global.currentUser = {
          ...global.currentUser,
          ...result.user
        }
      }
      
      // 🔥 MARCAR QUE DEBE REFRESCAR
      global.shouldRefreshHome = true
      
      setLoading(false)
      
      // 🔥 CERRAR MODAL Y MOSTRAR ALERT
      navigation.goBack()
      
      setTimeout(() => {
        Alert.alert("Éxito", `Usuario ${isEdit ? "actualizado" : "creado"} correctamente`)
      }, 400)
      
    } else {
      setLoading(false)
      Alert.alert("Error", result.error || "Ocurrió un error")
    }
  } catch (error) {
    setLoading(false)
    setUploadingImage(false)
    console.error('❌ Error al guardar:', error)
    Alert.alert("Error", "Ocurrió un error al guardar el usuario")
  }
}

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
      {/* Header decorativo */}
      <Animated.View
        style={{
          transform: [{ translateY: headerAnim }],
        }}
      >
        <LinearGradient
          colors={["#667eea", "#764ba2"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.decorativeHeader}
        >
          <View style={styles.headerShape1} />
          <View style={styles.headerShape2} />
          
          <View style={styles.headerContent}>
            <View style={styles.iconContainer}>
              <LinearGradient
                colors={["rgba(255,255,255,0.3)", "rgba(255,255,255,0.15)"]}
                style={styles.iconGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Ionicons name={isEdit ? "person-circle" : "person-add"} size={40} color="white" />
              </LinearGradient>
            </View>
            <Text style={styles.headerTitle}>{isEdit ? "Editar Usuario" : "Nuevo Usuario"}</Text>
            <Text style={styles.headerSubtitle}>
              {isEdit ? "Actualiza la información del usuario" : "Completa los datos para crear un usuario"}
            </Text>
          </View>
        </LinearGradient>
      </Animated.View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <Animated.View
          style={[
            styles.formContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Selector de Imagen */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Ionicons name="image" size={16} color="#667eea" /> Foto de Perfil
            </Text>
            
            <TouchableOpacity onPress={showImageOptions} disabled={loading || uploadingImage}>
              <Animated.View
                style={[
                  styles.imagePickerContainer,
                  {
                    transform: [{ scale: imageScale }],
                  },
                ]}
              >
                <LinearGradient
                  colors={['rgba(102, 126, 234, 0.1)', 'rgba(118, 75, 162, 0.05)']}
                  style={styles.imagePickerGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  {imageUri ? (
                    <Image source={{ uri: imageUri }} style={styles.selectedImage} />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Ionicons name="camera" size={40} color="#667eea" />
                      <Text style={styles.imagePlaceholderText}>Toca para seleccionar</Text>
                    </View>
                  )}
                  
                  {uploadingImage && (
                    <View style={styles.uploadingOverlay}>
                      <Ionicons name="cloud-upload" size={30} color="white" />
                      <Text style={styles.uploadingText}>Subiendo...</Text>
                    </View>
                  )}
                </LinearGradient>
              </Animated.View>
            </TouchableOpacity>
            
            <View style={styles.hintContainer}>
              <LinearGradient
                colors={["#F0F4FF", "#E0E7FF"]}
                style={styles.hintGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Ionicons name="information-circle" size={16} color="#667eea" />
                <Text style={styles.hint}>Toca la imagen para cambiarla desde la cámara o galería</Text>
              </LinearGradient>
            </View>
          </View>

          {/* Nombre */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Ionicons name="person" size={16} color="#667eea" /> Nombre Completo
            </Text>
            <View style={[styles.inputContainer, errors.name && styles.inputError]}>
              <Ionicons name="person-outline" size={20} color="#667eea" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Ingresa el nombre completo"
                placeholderTextColor="#999"
                value={name}
                onChangeText={(text) => {
                  setName(text)
                  if (errors.name) {
                    setErrors({ ...errors, name: null })
                  }
                }}
                editable={!loading}
              />
            </View>
            {errors.name && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={16} color="#FF3B30" />
                <Text style={styles.errorText}>{errors.name}</Text>
              </View>
            )}
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Ionicons name="mail" size={16} color="#667eea" /> Correo Electrónico
            </Text>
            <View style={[styles.inputContainer, errors.email && styles.inputError]}>
              <Ionicons name="mail-outline" size={20} color="#667eea" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="correo@ejemplo.com"
                placeholderTextColor="#999"
                value={email}
                onChangeText={(text) => {
                  setEmail(text)
                  if (errors.email) {
                    setErrors({ ...errors, email: null })
                  }
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!loading}
              />
            </View>
            {errors.email && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={16} color="#FF3B30" />
                <Text style={styles.errorText}>{errors.email}</Text>
              </View>
            )}
          </View>

          {/* Contraseña */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Ionicons name="lock-closed" size={16} color="#667eea" /> Contraseña {!isEdit && <Text style={styles.required}>*</Text>}
            </Text>
            <View style={[styles.inputContainer, errors.password && styles.inputError]}>
              <Ionicons name="lock-closed-outline" size={20} color="#667eea" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={isEdit ? "Dejar vacío para no cambiar" : "Mínimo 6 caracteres"}
                placeholderTextColor="#999"
                value={password}
                onChangeText={(text) => {
                  setPassword(text)
                  if (errors.password) {
                    setErrors({ ...errors, password: null })
                  }
                }}
                secureTextEntry={!showPassword}
                editable={!loading}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={20} color="#667eea" />
              </TouchableOpacity>
            </View>
            {errors.password && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={16} color="#FF3B30" />
                <Text style={styles.errorText}>{errors.password}</Text>
              </View>
            )}
          </View>

          {/* Botón Guardar */}
          <Animated.View
            style={{
              transform: [{ scale: buttonScale }],
            }}
          >
            <TouchableOpacity
              style={styles.buttonContainer}
              onPress={handleSave}
              disabled={loading || uploadingImage}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={loading || uploadingImage ? ["#999", "#777"] : ["#667eea", "#764ba2"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.button}
              >
                {loading || uploadingImage ? (
                  <View style={styles.loadingContainer}>
                    <Ionicons name="hourglass-outline" size={24} color="white" />
                    <Text style={styles.buttonText}>
                      {uploadingImage ? 'Subiendo imagen...' : 'Guardando...'}
                    </Text>
                  </View>
                ) : (
                  <>
                    <Ionicons name={isEdit ? "checkmark-circle" : "add-circle"} size={24} color="white" />
                    <Text style={styles.buttonText}>{isEdit ? "Actualizar Usuario" : "Crear Usuario"}</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          {/* Botón Cancelar */}
          <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()} disabled={loading || uploadingImage}>
            <LinearGradient
              colors={["rgba(102, 126, 234, 0.1)", "rgba(118, 75, 162, 0.05)"]}
              style={styles.cancelGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="close-circle-outline" size={20} color="#667eea" />
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  decorativeHeader: {
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: "hidden",
  },
  headerShape1: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(255,255,255,0.1)",
    top: -50,
    right: -40,
  },
  headerShape2: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(255,255,255,0.08)",
    bottom: -20,
    left: -30,
  },
  headerContent: {
    alignItems: "center",
    zIndex: 10,
  },
  iconContainer: {
    marginBottom: 16,
    borderRadius: 35,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  iconGradient: {
    padding: 16,
    borderRadius: 35,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "white",
    marginBottom: 6,
    textAlign: "center",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.9)",
    textAlign: "center",
    paddingHorizontal: 20,
  },
  scrollView: {
    flex: 1,
  },
  formContainer: {
    padding: 24,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 10,
    color: "#1A1A1A",
  },
  required: {
    color: "#FF3B30",
  },
  imagePickerContainer: {
    marginBottom: 8,
  },
  imagePickerGradient: {
    height: 200,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E8EAF6',
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  selectedImage: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    marginTop: 12,
    fontSize: 14,
    color: '#667eea',
    fontWeight: '500',
  },
  uploadingOverlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(102, 126, 234, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadingText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 16,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: "#E8EAF6",
    shadowColor: "#667eea",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  inputError: {
    borderColor: "#FF3B30",
    borderWidth: 2,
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
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    marginLeft: 4,
    gap: 6,
  },
  errorText: {
    color: "#FF3B30",
    fontSize: 13,
    fontWeight: "500",
  },
  hintContainer: {
    marginTop: 8,
    borderRadius: 12,
    overflow: "hidden",
  },
  hintGradient: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: "#D0D9FF",
  },
  hint: {
    fontSize: 13,
    color: "#667eea",
    fontWeight: "500",
    flex: 1,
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
    gap: 10,
  },
  buttonText: {
    color: "white",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cancelButton: {
    marginTop: 12,
    borderRadius: 16,
    overflow: "hidden",
  },
  cancelGradient: {
    flexDirection: "row",
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 2,
    borderColor: "rgba(102, 126, 234, 0.2)",
  },
  cancelButtonText: {
    color: "#667eea",
    fontSize: 16,
    fontWeight: "600",
  },
})