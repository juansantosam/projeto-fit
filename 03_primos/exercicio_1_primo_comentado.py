# Pede ao usuario um numero inteiro e converte a entrada para int
numero = int(input("Digite um numero inteiro: "))

# Comecamos assumindo que o numero e primo
eh_primo = True

# Numeros menores que 2 nao sao primos
if numero < 2:
    eh_primo = False
else:
    # Testa divisores de 2 ate numero - 1
    for divisor in range(2, numero):
        # Se o resto da divisao for 0, encontrou divisor exato
        if numero % divisor == 0:
            eh_primo = False  # Entao nao e primo
            break             # Para o loop porque ja achamos um divisor

# Mostra o resultado final
if eh_primo:
    print(f"{numero} e primo.")
else:
    print(f"{numero} nao e primo.")
