"use client"

import { useState, useEffect, useRef } from "react"
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, Alert, Animated, Image } from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { Ionicons } from "@expo/vector-icons"
import { UserViewModel } from "../viewmodels/UserViewModel"
import { UserCard } from "../components/UserCard"
import EmailModal from "../components/EmailModal"
import GLOBAL_CONFIG from '../config/global';

export default function HomeScreen({ navigation, route }) {
  const preloadedUsers = route.params?.preloadedUsers || []
  
  const [users, setUsers] = useState(preloadedUsers)
  const [refreshing, setRefreshing] = useState(false)
  
  //  USAR GLOBAL Y STATE
  const [currentUser, setCurrentUser] = useState(global.currentUser || route.params?.user)
  
  // Estados para el modal de email
  const [emailModalVisible, setEmailModalVisible] = useState(false);
  
  // Estado para el menú flotante
  const [fabMenuOpen, setFabMenuOpen] = useState(false);

  // Animaciones
  const fabScale = useRef(new Animated.Value(0)).current
  const headerAnim = useRef(new Animated.Value(0)).current
  const addUserAnim = useRef(new Animated.Value(0)).current
  const emailAnim = useRef(new Animated.Value(0)).current

  const userViewModel = new UserViewModel()

  //  EFECTO PARA DETECTAR CAMBIOS EN GLOBAL AL MONTAR
  useEffect(() => {
    if (global.currentUser) {
      console.log('👤 Usuario global detectado:', global.currentUser.name)
      setCurrentUser(global.currentUser)
    }
  }, [])

  // Solo cargar usuarios si NO vienen precargados
  useEffect(() => {
    if (preloadedUsers.length === 0) {
      loadUsers()
    }
  }, [])

  //  EFECTO PRINCIPAL: Detectar cuando vuelve de UserForm
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      console.log('🔍 HomeScreen recibió focus')
      
      //  Verificar si debe refrescar (viene de UserForm)
      if (global.shouldRefreshHome) {
        console.log('🔄 Flag de refresh detectado, recargando usuarios...')
        loadUsers()
        global.shouldRefreshHome = false // Limpiar flag
      }
      
      // Actualizar usuario desde global
      if (global.currentUser) {
        console.log('🔄 Actualizando usuario desde global:', global.currentUser.name)
        setCurrentUser(global.currentUser)
      }
      
      // Reiniciar animaciones
      headerAnim.setValue(-100)
      fabScale.setValue(0)
      
      setTimeout(() => {
        Animated.parallel([
          Animated.spring(fabScale, {
            toValue: 1,
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }),
          Animated.spring(headerAnim, {
            toValue: 0,
            tension: 40,
            friction: 8,
            useNativeDriver: true,
          }),
        ]).start()
      }, 100)
    })

    return unsubscribe
  }, [navigation])

  // Resetear animaciones cuando el componente se desmonta
  useEffect(() => {
    return () => {
      headerAnim.setValue(0)
      fabScale.setValue(1)
    }
  }, [])

  useEffect(() => {
  // Detectar cuando vuelve de UserForm con usuario actualizado
  if (route.params?.updatedUser) {
    console.log('🔄 Actualizando usuario logueado:', route.params.updatedUser.name)
    setCurrentUser(route.params.updatedUser)
    
    // Limpiar el parámetro para que no se aplique múltiples veces
    navigation.setParams({ updatedUser: undefined })
  }
}, [route.params?.updatedUser])

  // Animaciones para el menú flotante
  useEffect(() => {
    if (fabMenuOpen) {
      Animated.parallel([
        Animated.spring(addUserAnim, {
          toValue: 1,
          tension: 40,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.spring(emailAnim, {
          toValue: 1,
          tension: 40,
          friction: 7,
          useNativeDriver: true,
          delay: 50,
        }),
      ]).start()
    } else {
      Animated.parallel([
        Animated.spring(addUserAnim, {
          toValue: 0,
          tension: 40,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.spring(emailAnim, {
          toValue: 0,
          tension: 40,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start()
    }
  }, [fabMenuOpen])

  const loadUsers = async () => {
    const result = await userViewModel.fetchUsers()
    if (result.success) {
      setUsers(result.users)
    } else {
      Alert.alert("Error", result.error)
    }
  }

  const onRefresh = async () => {
    setRefreshing(true)
    
    const result = await userViewModel.fetchUsers()
    if (result.success) {
      setUsers(result.users)
    } else {
      Alert.alert("Error", result.error)
    }
    
    setRefreshing(false)
  }

  // Función para enviar email
 const handleSendEmail = async (emailData) => {
  console.log('📨 Enviando correo:', emailData);
    
  try {
    const response = await fetch(`${GLOBAL_CONFIG.BFF_URL}/notify/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Error del servidor:', errorText);
      throw new Error(`Error ${response.status}: ${errorText}`);
    }

    const result = await response.json();
    console.log('✅ Correo enviado a la cola:', result);
    return result;
  } catch (error) {
    console.error('❌ Error enviando correo:', error);
    throw error;
  }
};

  // Función para abrir el modal de email
  const handleOpenEmailModal = () => {
    setFabMenuOpen(false);
    setEmailModalVisible(true);
  };

  const handleDelete = async (id) => {
    Alert.alert("Confirmar", "¿Estás seguro de eliminar este usuario?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          const result = await userViewModel.deleteUser(id)
          if (result.success) {
            setUsers(users.filter((u) => u.id !== id))
            Alert.alert("Éxito", "Usuario eliminado")
          } else {
            Alert.alert("Error", result.error)
          }
        },
      },
    ])
  }

  const handleEdit = (user) => {
    navigation.navigate("UserForm", { 
      user,
      isEdit: true,
    })
  }

  const handleAdd = () => {
    setFabMenuOpen(false);
    navigation.navigate("UserForm", {
      isEdit: false,
    })
  }

  const handleLogout = () => {
    Alert.alert("Cerrar Sesión", "¿Estás seguro de cerrar sesión?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Salir",
        onPress: () => {
          global.currentUser = null
          global.authToken = null
          setCurrentUser(null)
          console.log('👋 Cerrando sesión...')
          navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
          })
        },
      },
    ])
  }

  const toggleFabMenu = () => {
    setFabMenuOpen(!fabMenuOpen);
  };

  return (
    <View style={styles.container}>
      <Animated.View
        style={{
          transform: [{ translateY: headerAnim }],
        }}
      >
        <LinearGradient 
          colors={["#667eea", "#764ba2"]} 
          start={{ x: 0, y: 0 }} 
          end={{ x: 1, y: 1 }} 
          style={styles.header}
        >
          {/* Decoración de fondo en el header */}
          <View style={styles.headerShape1} />
          <View style={styles.headerShape2} />
          
          <View style={styles.headerContent}>
            <View style={styles.userInfo}>
              <View style={styles.avatarContainer}>
                {currentUser?.imageUrl ? (
                  <>
                    <Image
                      source={{ uri: currentUser.imageUrl }}
                      style={styles.avatar}
                    />
                    <View style={styles.avatarBorder} />
                  </>
                ) : (
                  <View style={styles.defaultAvatarContainer}>
                    <LinearGradient
                      colors={["rgba(255,255,255,0.3)", "rgba(255,255,255,0.2)"]}
                      style={styles.defaultAvatarGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Ionicons name="person" size={32} color="white" />
                    </LinearGradient>
                  </View>
                )}
              </View>
              <View style={styles.greetingContainer}>
                <Text style={styles.greeting}>¡Hola de nuevo!</Text>
                <Text style={styles.userName}>{currentUser?.name || 'Usuario'}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
              <LinearGradient
                colors={["rgba(255,255,255,0.3)", "rgba(255,255,255,0.1)"]}
                style={styles.logoutGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Ionicons name="log-out-outline" size={22} color="white" />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <View style={styles.statsCard}>
            <LinearGradient
              colors={["rgba(255,255,255,0.25)", "rgba(255,255,255,0.15)"]}
              style={styles.statsGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.statItem}>
                <Ionicons name="people" size={24} color="white" />
                <View style={styles.statTextContainer}>
                  <Text style={styles.statNumber}>{users.length}</Text>
                  <Text style={styles.statLabel}>Usuarios</Text>
                </View>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Ionicons name="checkmark-circle" size={24} color="white" />
                <View style={styles.statTextContainer}>
                  <Text style={styles.statNumber}>100%</Text>
                  <Text style={styles.statLabel}>Activos</Text>
                </View>
              </View>
            </LinearGradient>
          </View>
        </LinearGradient>
      </Animated.View>

      <FlatList
        data={users}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item, index }) => <UserCard user={item} onEdit={handleEdit} onDelete={handleDelete} index={index} />}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            colors={["#667eea"]}
            tintColor="#667eea"
          />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconContainer}>
              <LinearGradient
                colors={["#F0F4FF", "#E0E7FF"]}
                style={styles.emptyIconGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Ionicons name="people-outline" size={48} color="#667eea" />
              </LinearGradient>
            </View>
            <Text style={styles.emptyText}>No hay usuarios registrados</Text>
            <Text style={styles.emptySubtext}>Toca el botón + para agregar el primero</Text>
          </View>
        }
      />

      {/* Menú Flotante con Botones Múltiples */}
      <View style={styles.fabContainer}>
        {/* Botón de Enviar Email */}
        <Animated.View
          style={[
            styles.fabSecondary,
            {
              opacity: emailAnim,
              transform: [
                { scale: emailAnim },
                {
                  translateY: emailAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -80],
                  }),
                },
              ],
            },
          ]}
        >
          <TouchableOpacity onPress={handleOpenEmailModal} activeOpacity={0.8}>
            <LinearGradient
              colors={["#667eea", "#764ba2"]}
              style={styles.fabSecondaryGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="mail" size={24} color="white" />
            </LinearGradient>
          </TouchableOpacity> 
        </Animated.View>

        {/* Botón de Agregar Usuario */}
        <Animated.View
          style={[
            styles.fabSecondary,
            {
              opacity: addUserAnim,
              transform: [
                { scale: addUserAnim },
                {
                  translateY: addUserAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -140],
                  }),
                },
              ],
            },
          ]}
        >
          <TouchableOpacity onPress={handleAdd} activeOpacity={0.8}>
            <LinearGradient
              colors={["#667eea", "#764ba2"]}
              style={styles.fabSecondaryGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="person-add" size={24} color="white" />
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Botón Principal del Menú */}
        <Animated.View
          style={{
            transform: [{ scale: fabScale }],
          }}
        >
          <TouchableOpacity onPress={toggleFabMenu} activeOpacity={0.9}>
            <LinearGradient
              colors={["#667eea", "#764ba2"]}
              style={styles.fabPrimary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons 
                name={fabMenuOpen ? "close" : "add"} 
                size={32} 
                color="white" 
              />
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </View>

      {/* Modal de Envío de Email */}
      <EmailModal
        visible={emailModalVisible}
        onClose={() => setEmailModalVisible(false)}
        onSendEmail={handleSendEmail}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  header: {
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
  },
  headerShape1: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.1)',
    top: -30,
    right: -30,
  },
  headerShape2: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.08)',
    bottom: 20,
    left: -20,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    zIndex: 10,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    marginRight: 16,
    position: 'relative',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ddd',
  },
  avatarBorder: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.5)',
    top: 0,
    left: 0,
  },
  greetingContainer: {
    flex: 1,
  },
  greeting: {
    fontSize: 14,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "500",
    marginBottom: 2,
  },
  userName: {
    fontSize: 22,
    fontWeight: "bold",
    color: "white",
  },
  logoutButton: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  logoutGradient: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  statsCard: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  statsGradient: {
    flexDirection: 'row',
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statTextContainer: {
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: 16,
  },
  listContent: {
    paddingVertical: 16,
    paddingBottom: 160, // Más espacio para los botones flotantes
  },
  emptyContainer: {
    padding: 60,
    alignItems: "center",
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    overflow: 'hidden',
    marginBottom: 20,
  },
  emptyIconGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#D0D9FF',
  },
  emptyText: {
    fontSize: 18,
    color: "#333",
    fontWeight: "700",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#999",
    textAlign: 'center',
  },
  // Estilos para el menú flotante
  fabContainer: {
    position: "absolute",
    right: 24,
    bottom: 24,
    alignItems: "center",
    zIndex: 999,
  },
  fabPrimary: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#667eea",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  fabSecondary: {
    position: "absolute",
    right: 0,
    bottom: 0,
    alignItems: "center",
    marginBottom: 8,
  },
  fabSecondaryGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#667eea",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  fabLabelContainer: {
    position: "absolute",
    right: 70,
    top: 15,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  fabLabel: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  defaultAvatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  defaultAvatarGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.5)',
  },
})