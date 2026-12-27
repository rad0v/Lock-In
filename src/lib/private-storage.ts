import AsyncStorage from "@react-native-async-storage/async-storage";
import { createPrivateStorage } from "../data/private-storage";
export const privateStorage = createPrivateStorage(AsyncStorage);
