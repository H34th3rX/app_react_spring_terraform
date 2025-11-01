import { NavigationContainer } from "@react-navigation/native"
import { createNativeStackNavigator } from "@react-navigation/native-stack"
import LoginScreen from "./src/views/LoginScreen"
import HomeScreen from "./src/views/HomeScreen"
import UserFormScreen from "./src/views/UserFormScreen"

const Stack = createNativeStackNavigator()
global.shouldRefreshHome = false

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right', 
        }}
      >
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{
            gestureEnabled: false,
          }}
        />

        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{
            gestureEnabled: false,
          }}
        />

        <Stack.Screen
          name="UserForm"
          component={UserFormScreen}
          options={{
            presentation: "card",
            animation: "slide_from_bottom",
            gestureEnabled: true,
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  )
}