import type { WelcomeRawData } from "../types/welcome.types.js";
import type { WelcomeResponseDTO } from "../dto/welcome.response.dto.js";

export class WelcomeMapper {
    public static toResponseDTO(raw: WelcomeRawData): WelcomeResponseDTO {
        return {
            greeting: raw.msg,
            timestamp: (raw.createdAt ?? new Date()).toISOString(),
        };
    }

    public static toResponseDTOList(rawList: WelcomeRawData[]): WelcomeResponseDTO[] {
        return rawList.map((item) => this.toResponseDTO(item));
    }
}