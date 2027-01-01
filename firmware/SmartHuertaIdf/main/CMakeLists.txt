idf_component_register(SRCS "main.cpp" "oled.cpp"
                       PRIV_REQUIRES esp_driver_gpio esp_driver_i2c esp_adc esp_timer)
target_include_directories(${COMPONENT_LIB} PRIVATE "../../SmartHuertaV1")
